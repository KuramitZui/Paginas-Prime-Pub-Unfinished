import React, { useState, useEffect } from 'react';
import { FaEnvelope, FaLock, FaEye, FaEyeSlash, FaSignInAlt } from 'react-icons/fa';
import myImage from "../media/logo-nobg.png";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { useNavigate } from 'react-router-dom';

import "../App.css";

const useWindowWidth = () => {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return width;
};

const Login = () => {
  const navigate = useNavigate();
  const [showScrollTop, setShowScrollTop] = useState(false);
  const width = useWindowWidth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleResize = () => {
    setIsMobile(window.innerWidth <= 768);
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    const email = e.target.email.value.trim();
    const password = e.target.password.value.trim();

    try {
      setIsLoading(true);
      setErrorMessage("");

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Retrieve the user document
      const userDoc = await getDoc(doc(db, "admins", user.uid));
      if (!userDoc.exists()) {
        await signOut(auth);
        throw new Error("Admin data not found in Firestore.");
      }
      const userData = userDoc.data();

      // Check if disabled
      if (userData.disabled === true) {
        await signOut(auth);
        setErrorMessage("Your account is disabled. Please contact support.");
        setIsLoading(false);
        return;
      }

      // Allow access
      window.location.href = "/profile";
    } catch (error) {
      console.error("Login error:", error);
      setErrorMessage("Login failed. " + error.message);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "admins", user.uid));
          if (!userDoc.exists()) {
            // No admin doc, sign out
            await signOut(auth);
            return;
          }
          const userData = userDoc.data();
          if (userData.disabled === true) {
            await signOut(auth);
            setErrorMessage("Your account is disabled. Please contact support.");
            return;
          }
          window.location.href = "/profile";
        } catch (err) {
          console.error("Error during auth state check:", err);
          // Sign out in case of error
          await signOut(auth);
        }
      }
    });

    window.addEventListener('scroll', () => setShowScrollTop(window.scrollY > 100));
    window.addEventListener('resize', handleResize);

    return () => {
      unsubscribe();
      window.removeEventListener('scroll', () => setShowScrollTop(window.scrollY > 100));
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div>
      {/* Background */}
      <div style={{
        position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
        backgroundColor: "#FFFDF6", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed",
        zIndex: -1,
      }} />

      {/* Home/Login Section */}
      <div id="home" style={{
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

          <form onSubmit={handleLogin} style={{
            width: isMobile ? "100%" : "30%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "15px",
            ...(!isMobile && {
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
            }}>LOGIN</h2>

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

            {errorMessage && (
              <div style={{ color: "red", fontSize: "0.85rem", marginTop: "5px", alignSelf: "flex-start" }}>
                {errorMessage}
              </div>
            )}

            {/* Login Button */}
            {isLoading ? (
              <div style={{ marginTop: "10px", display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{
                  border: "4px solid #f3f3f3",
                  borderTop: "4px solid #981D16",
                  borderRadius: "50%",
                  width: "24px",
                  height: "24px",
                  animation: "spin 1s linear infinite"
                }} />
                <span style={{ fontSize: "1.1rem", color: "#981D16" }}>Logging in...</span>
              </div>
            ) : (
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
                <FaSignInAlt /> Login
              </button>
            )}

          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;

