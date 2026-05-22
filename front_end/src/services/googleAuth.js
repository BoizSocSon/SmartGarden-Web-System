// Google OAuth Handler
export const initializeGoogleSignIn = (clientId) => {
  return new Promise((resolve, reject) => {
    // Check if Google Script is loaded
    if (!window.google) {
      setTimeout(() => {
        if (!window.google) {
          reject(new Error('Google Sign-In library not loaded'));
        } else {
          resolve();
        }
      }, 1000);
      return;
    }
    resolve();
  });
};

export const handleGoogleSignIn = (clientId) => {
  return new Promise((resolve, reject) => {
    if (!window.google) {
      reject(new Error('Google Sign-In not available'));
      return;
    }

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        resolve(response.credential); // This is the idToken
      },
    });

    // Create the sign-in button element
    const buttonDiv = document.createElement('div');
    document.body.appendChild(buttonDiv);
    
    window.google.accounts.id.renderButton(buttonDiv, {
      type: 'standard',
      size: 'large',
      text: 'signin_with',
    });

    // Simulate button click
    const button = buttonDiv.querySelector('button');
    if (button) {
      button.click();
    }

    document.body.removeChild(buttonDiv);
  });
};

export const openGoogleSignInPopup = async (clientId) => {
  return new Promise((resolve, reject) => {
    if (!window.google) {
      reject(new Error('Google Sign-In not available'));
      return;
    }

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        resolve(response.credential);
      },
    });

    // Trigger the One Tap UI or redirect to Google Sign-In
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        // If One Tap UI is not displayed, fall back to the manual sign-in button
        reject(new Error('Could not display Google Sign-In'));
      }
    });
  });
};
