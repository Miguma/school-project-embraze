import { CognitoUserPool, CognitoUser, AuthenticationDetails } from 'amazon-cognito-identity-js'

// ─── OTP User Pool (email-only login) ────────────────────────────────────────
const otpPoolData = {
  UserPoolId: import.meta.env.VITE_COGNITO_OTP_USER_POOL_ID || 'ap-southeast-1_JcKR961eg',
  ClientId: import.meta.env.VITE_COGNITO_OTP_CLIENT_ID || 'nmo8m7cs11ckhh3jk6ckn3sr9'
}
const otpUserPool = new CognitoUserPool(otpPoolData)

// Step 1: sign up (or resend code if already exists) — Cognito emails the code
export const requestEmailOtp = (email) => {
  return new Promise((resolve, reject) => {
    otpUserPool.signUp(email, `Embraze#${Date.now()}!`, [], null, (err, result) => {
      if (!err) {
        // New user — confirmation code sent automatically on sign up
        resolve({ cognitoUser: result.user, isNewUser: true })
        return
      }

      if (err.code === 'UsernameExistsException') {
        const cognitoUser = new CognitoUser({ Username: email, Pool: otpUserPool })
        
        // For existing users, always use forgot password flow
        // This works for both confirmed and unconfirmed users
        console.log('🔄 Existing user detected - using forgotPassword flow')
        cognitoUser.forgotPassword({
          onSuccess: () => {
            console.log('✅ forgotPassword initiated successfully')
            resolve({ cognitoUser, alreadyConfirmed: true, isNewUser: false, needsPasswordReset: true })
          },
          onFailure: (forgotErr) => {
            console.error('❌ Forgot password error:', forgotErr)
            // If forgot password fails, fall back to resend confirmation
            if (forgotErr.code === 'InvalidParameterException' && forgotErr.message?.includes('Cannot reset password')) {
              console.log('⚠️ User not confirmed yet, trying resendConfirmationCode')
              cognitoUser.resendConfirmationCode((resendErr) => {
                if (!resendErr) {
                  console.log('✅ resendConfirmationCode succeeded')
                  resolve({ cognitoUser, isNewUser: false, alreadyConfirmed: false })
                } else {
                  reject(resendErr)
                }
              })
            } else {
              // Still resolve with alreadyConfirmed for other errors
              resolve({ cognitoUser, alreadyConfirmed: true, isNewUser: false })
            }
          }
        })
      } else {
        reject(err)
      }
    })
  })
}

// Step 2: confirm the code — marks email as verified (for NEW users only)
export const verifyEmailOtp = (cognitoUser, code) => {
  return new Promise((resolve, reject) => {
    cognitoUser.confirmRegistration(code, true, (err, result) => {
      if (err) {
        reject(err)
        return
      }
      
      // After confirmation, get user attributes to retrieve the sub (unique user ID)
      cognitoUser.getUserAttributes((attrErr, attributes) => {
        if (attrErr) {
          // Fallback: use sanitized email as userId if we can't get sub
          const sanitizedEmail = cognitoUser.username.replace(/[.#$[\]]/g, '_')
          resolve({ user: cognitoUser, session: result, userId: sanitizedEmail })
          return
        }
        
        // Find the 'sub' attribute (unique Cognito user ID)
        const subAttr = attributes?.find(attr => attr.getName() === 'sub')
        const userId = subAttr ? subAttr.getValue() : cognitoUser.username.replace(/[.#$[\]]/g, '_')
        
        resolve({ user: cognitoUser, session: result, userId })
      })
    })
  })
}

// Step 3: Sign in with password (for EXISTING confirmed users)
export const signInWithPassword = (email, password) => {
  return new Promise((resolve, reject) => {
    const cognitoUser = new CognitoUser({ Username: email, Pool: otpUserPool })
    const authDetails = new AuthenticationDetails({ Username: email, Password: password })
    
    cognitoUser.authenticateUser(authDetails, {
      onSuccess: (session) => {
        // Get user attributes to retrieve the sub (unique user ID)
        cognitoUser.getUserAttributes((attrErr, attributes) => {
          if (attrErr) {
            // Fallback: use sanitized email as userId
            const sanitizedEmail = email.replace(/[.#$[\]]/g, '_')
            resolve({ user: cognitoUser, session, userId: sanitizedEmail })
            return
          }
          
          // Find the 'sub' attribute (unique Cognito user ID)
          const subAttr = attributes?.find(attr => attr.getName() === 'sub')
          const userId = subAttr ? subAttr.getValue() : email.replace(/[.#$[\]]/g, '_')
          
          resolve({ user: cognitoUser, session, userId })
        })
      },
      onFailure: (err) => {
        reject(err)
      }
    })
  })
}

// Step 4: Verify password reset code and sign in (for returning OTP users)
export const verifyPasswordResetCode = (cognitoUser, code, newPassword) => {
  return new Promise((resolve, reject) => {
    cognitoUser.confirmPassword(code, newPassword, {
      onSuccess: () => {
        // Password reset successful, now sign in with new password
        const authDetails = new AuthenticationDetails({
          Username: cognitoUser.username,
          Password: newPassword
        })
        
        cognitoUser.authenticateUser(authDetails, {
          onSuccess: (session) => {
            // Get user attributes to retrieve the sub (unique user ID)
            cognitoUser.getUserAttributes((attrErr, attributes) => {
              if (attrErr) {
                const sanitizedEmail = cognitoUser.username.replace(/[.#$[\]]/g, '_')
                resolve({ user: cognitoUser, session, userId: sanitizedEmail })
                return
              }
              
              const subAttr = attributes?.find(attr => attr.getName() === 'sub')
              const userId = subAttr ? subAttr.getValue() : cognitoUser.username.replace(/[.#$[\]]/g, '_')
              
              resolve({ user: cognitoUser, session, userId })
            })
          },
          onFailure: (authErr) => {
            reject(authErr)
          }
        })
      },
      onFailure: (err) => {
        reject(err)
      }
    })
  })
}
