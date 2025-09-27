import React, { useState } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth'; // Adjust path if needed
import { auth } from '../firebase'; // Adjust path if needed
import { FaEnvelope, FaLock, FaUser, FaEye, FaEyeSlash, FaRegUser } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import ReCAPTCHA from 'react-google-recaptcha'; // reCAPTCHA component
import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import myImage from "../media/logo-nobg.png"; // Your logo image

function Register() {
  const navigate = useNavigate(); // For navigation
  const [email, setEmail] = useState('');
  const [name, setName] = useState(''); // Name input
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isHuman, setIsHuman] = useState(false); // reCAPTCHA status
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorText, setErrorText] = useState('');
  const getFriendlyErrorMessage = (errorCode) => {
  switch (errorCode) {
    case 'auth/email-already-in-use':
      return 'This email is already registered.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/missing-password':
      return 'Please enter a password.';
    case 'auth/internal-error':
      return 'Something went wrong. Please try again later.';
    default:
      return 'Registration failed. Please try again.';
  }
};

  const handleRegisterSubmit = async (e) => {
  e.preventDefault();

  if (!isHuman) {
    setMessage('Please complete the CAPTCHA to proceed.');
    return;
  }

  try {
    // Create user in Firebase Authentication
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Save additional user info in Firestore
    await setDoc(doc(db, "admins", user.uid), {
      uid: user.uid,
      name: name,
      email: user.email,
      password: password,
    });

    setShowSuccessModal(true); // Show success modal
  } catch (error) {
    console.error('Firebase error:', error);
    const friendlyMessage = getFriendlyErrorMessage(error.code);
    setErrorText(friendlyMessage);
    setShowErrorModal(true);
  }
};



  const handleCaptchaChange = (value) => {
  if (value) {
    setIsHuman(true); // CAPTCHA is completed
  } else {
    setIsHuman(false); // CAPTCHA is not completed
  }
};

  return (
    <div>
      {/* Background */}
      <div style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: "#FFFDF6",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
        zIndex: -1,
      }} />

      {/* Home/Register Section */}
      <div id="register" style={{
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px"
      }}>
        <div style={{
          width: isMobile ? "100%" : "60%",
          height: isMobile ? "70%" : "60%",
          backgroundColor: "#FAF6E9",
          borderRadius: "16px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
          padding: "30px",
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          alignItems: "center",
          gap: "30px"
        }}>
          {/* Logo */}
          <div style={{
            width: isMobile ? "100%" : "70%",
            display: "flex",
            justifyContent: "center"
          }}>
            <img src={myImage} alt="Logo" style={{
              width: "100%",
              maxWidth: "500px",
              height: "auto",
              objectFit: "contain"
            }} />
          </div>

          <form onSubmit={handleRegisterSubmit} style={{
            width: isMobile ? "100%" : "30%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "15px",
            ...( !isMobile && {
              height: "70%",
              maxHeight: "400px",
              padding: "30px",
              borderRadius: "12px",
              boxShadow: "0 4px 20px rgba(33, 52, 68, 0.37)",
              backgroundColor: "#FAF6E9"
            })
          }}>

            <h2 style={{
              fontFamily: "Funnel",
              fontSize: "2rem",
              color: "#051522ff",
              marginBottom: "10px"
            }}>REGISTER</h2>

            {/* Name Field */}
            <div style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              border: "1px solid #ccc",
              borderRadius: "8px",
              padding: "10px"
            }}>
              <FaUser style={{ marginRight: "10px", color: "Black" }} />
              <input
                type="text" name="name" required placeholder="Name" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  width: "100%",
                  fontSize: "1rem",
                  background: "transparent"
                }}
              />
            </div>

            {/* Email Field */}
            <div style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              border: "1px solid #ccc",
              borderRadius: "8px",
              padding: "10px"
            }}>
              <FaEnvelope style={{ marginRight: "10px", color: "Black" }} />
              <input
                type="email" name="email" required placeholder="Email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  width: "100%",
                  fontSize: "1rem",
                  background: "transparent"
                }}
              />
            </div>

            {/* Password Field */}
            <div style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              border: "1px solid #ccc",
              borderRadius: "8px",
              padding: "10px"
            }}>
              <FaLock style={{ marginRight: "10px", color: "Black" }} />
              <input
                type={showPassword ? "text" : "password"} name="password" required placeholder="Password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  width: "100%",
                  fontSize: "1rem",
                  background: "transparent"
                }}
              />
              <div onClick={() => setShowPassword(!showPassword)} style={{ cursor: "pointer" }}>
                {showPassword ? <FaEyeSlash color="Black" /> : <FaEye color="#981D16" />}
              </div>
            </div>

            {message && (
              <div style={{ color: message.startsWith('Registration failed') ? 'red' : 'green', fontSize: "0.85rem", marginTop: "5px", alignSelf: "flex-start" }}>
                {message}
              </div>
            )}

            {/* reCAPTCHA Verification */}
            <div style={{ marginTop: "10px" }}>
              <ReCAPTCHA
                sitekey="6LcuwTQrAAAAAN6Duik8mhvGL5MgRDllIXZxWmM9" // Replace with your reCAPTCHA site key
                onChange={handleCaptchaChange}
              />
            </div>

            {/* Register Button */}
            <button type="submit" style={{
              width: "60%",
              padding: "10px",
              fontSize: "1.1rem",
              backgroundColor: "#981D16",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontFamily: "Proxima",
              marginTop: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px"
            }}>
              Register
            </button>

            {/* Register Link */}
            <div style={{
              marginTop: "15px",
              fontSize: "0.9rem",
              textAlign: "center"
            }}>
              <span>Already have an account?</span>
              <button 
                type="button" 
                onClick={() => navigate('/login')} // Navigate to register page
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#981D16",
                  cursor: "pointer",
                  fontWeight: "bold"
                }}
              >
                Login
              </button>
            </div>
          </form>
        </div>
      </div>
      
        {showSuccessModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
          backgroundColor: "rgba(0,0,0,0.5)", display: "flex",
          justifyContent: "center", alignItems: "center", zIndex: 9999,
        }}
          onClick={() => navigate('/login')}
        >
          <div onClick={(e) => e.stopPropagation()} style={{
            backgroundColor: "white", padding: "30px", borderRadius: "12px",
            maxWidth: "400px", width: "90%", textAlign: "center",
            boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
          }}>
            <h2 style={{ marginBottom: "20px", color: "#051522ff" }}>Registration Successful!</h2>
            <p style={{ marginBottom: "20px" }}>You can now log in to your account.</p>
            <button onClick={() => navigate('/login')} style={{
              backgroundColor: "#981D16", color: "white", border: "none",
              padding: "10px 20px", borderRadius: "8px", cursor: "pointer"
            }}>
              OK
            </button>
          </div>
        </div>
      )}

    {showErrorModal && (
      <div style={{
        position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
        backgroundColor: "rgba(0,0,0,0.5)", display: "flex",
        justifyContent: "center", alignItems: "center", zIndex: 9999,
      }}
        onClick={() => setShowErrorModal(false)}
      >
        <div onClick={(e) => e.stopPropagation()} style={{
          backgroundColor: "white", padding: "30px", borderRadius: "12px",
          maxWidth: "400px", width: "90%", textAlign: "center",
          boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
        }}>
          <h2 style={{ marginBottom: "20px", color: "#B00020" }}>Registration Failed</h2>
          <p style={{ marginBottom: "20px", color: "#333" }}>{errorText}</p>
          <button onClick={() => setShowErrorModal(false)} style={{
            backgroundColor: "#981D16", color: "white", border: "none",
            padding: "10px 20px", borderRadius: "8px", cursor: "pointer"
          }}>
            Close
          </button>
        </div>
      </div>
    )}


    </div>

    
  )
  
  ;
}

export default Register;
