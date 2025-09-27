import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { auth, db, storage } from '../firebase';
import { onAuthStateChanged, updateEmail, updatePassword, signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { sendEmailVerification } from 'firebase/auth';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import myImage from "../media/logo-nobg.png";
import defaultpic from "../media/defaultpic.png";

const useWindowWidth = () => {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return width;
};

function Settings() {
  const [user, setUser ] = useState(null);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPicture, setNewPicture] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false);
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [showDisabledModal, setShowDisabledModal] = useState(false);

  // Track focused input field for underline highlight
  const [focusedField, setFocusedField] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();
  const width = useWindowWidth();
  const isMobile = width <= 768;

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser ) => {
      if (firebaseUser ) {
        const adminRef = doc(db, 'admins', firebaseUser.uid);

        const unsubscribeSnapshot = onSnapshot(adminRef, (adminSnap) => {
          if (adminSnap.exists()) {
            const userData = adminSnap.data();
            setUser(userData);
            setNewName(userData.name);
            setNewEmail(userData.email);
            if (userData.disabled) {
              setShowDisabledModal(true);
            } else {
              setShowDisabledModal(false);
            }
          } else {
            console.error('Admin document not found.');
            setUser(null);
          }
        });
        return () => unsubscribeSnapshot();
      } else {
        navigate('/login');
      }
    });
    return () => unsubscribeAuth();
  }, [navigate]);

  const handleDisabledModalOk = () => {
    setShowDisabledModal(false);
    signOut(auth)
      .then(() => {
        navigate('/login');
      })
      .catch((error) => {
        console.error('Error logging out: ', error);
      });
  };

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const previewURL = URL.createObjectURL(file);
      setNewPicture(previewURL);
      setFile(file);
      setPreview(previewURL);
    }
  };

  const handleSaveChanges = async () => {
    setLoading(true);

    if (newEmail !== user.email) {
      try {
        await updateEmail(auth.currentUser , newEmail);
        setMessage("Please verify your new email address before changing it.");
        await sendEmailVerification(auth.currentUser );
      } catch (error) {
        console.error("Error updating email: ", error);
        setLoading(false);
        return;
      }
    }

    if (newPassword) {
      try {
        const credential = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
        await reauthenticateWithCredential(auth.currentUser, credential);
        await updatePassword(auth.currentUser, newPassword);
        setMessage("Password updated successfully!");
        setCurrentPassword('');
        setNewPassword('');
      } catch (error) {
        setLoading(false);
        setMessage("Reauthentication failed. Please check your current password.");
        console.error("Reauthentication error:", error);
        return;
      }
    }

    const adminRef = doc(db, 'admins', user.uid);
    const updatedData = {
      name: newName,
      email: newEmail,
    };

    if (newPassword) {
      updatedData.password = newPassword;
    }

    if (newPicture && newPicture.startsWith('blob:')) {
      try {
        const storageRef = ref(storage, `profile_pictures/${user.uid}`);
        await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(storageRef);
        updatedData.profile_picture = downloadURL;
      } catch (uploadError) {
        console.error("Error uploading profile picture: ", uploadError);
      }
    }

    try {
      await updateDoc(adminRef, updatedData);
      setShowSaveConfirmation(false);
      setMessage("Profile updated successfully!");
      setFile && setPreview(null);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
    } catch (error) {
      console.error("Error updating Firestore data: ", error);
    }

    setLoading(false);
    setShowSaveConfirmation(false);
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  if (!user) return null;

  // Input style with underline only and highlight on focus
  const getInputStyle = (fieldName) => ({
    padding: '8px 6px',
    border: 'none',
    borderBottom: focusedField === fieldName ? '2px solid #981D16' : '1px solid #ccc',
    fontSize: '1rem',
    outline: 'none',
    boxSizing: 'border-box',
    width: '100%',
    marginBottom: '20px',
    backgroundColor: 'transparent',
    transition: 'border-color 0.3s ease',
    height: '36px',
    fontFamily: 'Proxima, sans-serif',
    // Remove default input background on disabled fields even though disabled
    // This leaves a line only and lighter text for disabled
    color: (fieldName === 'adminType' || fieldName === 'position') ? '#666' : '#051522',
    cursor: (fieldName === 'adminType' || fieldName === 'position') ? 'default' : 'text'
  });

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
      backgroundColor: '#FFFDF6',
      fontFamily: 'Proxima, sans-serif',
      overflowX: 'hidden'
    }}>

      {/* Top Bar */}
      <div style={{
        backgroundColor: '#FAF6E9',
        padding: '15px 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid #ddd'
      }}>
        {isMobile && (
          <button onClick={() => setShowSidebar(!showSidebar)} style={{
            fontSize: '1.5rem',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}>
            ☰
          </button>
        )}
        <h2 style={{ margin: 0, fontFamily: 'Funnel', color: '#051522', fontSize: '1.5rem' }}>
          Admin Dashboard - {user.adminType || 'N/A'}
        </h2>
      </div>

      {/* Main Content */}
      <div style={{
        display: 'flex',
        flex: '1 0 auto',
        flexDirection: 'row',
        backgroundColor: '#FFFDF6'
      }}>

        {/* Sidebar Overlay (Mobile Only) */}
        {isMobile && showSidebar && (
          <div
            onClick={() => setShowSidebar(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              backgroundColor: 'rgba(0,0,0,0.3)',
              zIndex: 900
            }}
          />
        )}

        {/* Sidebar */}
        <div style={{
          position: isMobile ? 'fixed' : 'relative',
          top: 0,
          left: 0,
          height: isMobile ? '100vh' : 'auto',
          width: '220px',
          backgroundColor: '#FAF6E9',
          padding: '20px',
          boxShadow: '2px 0 5px rgba(0,0,0,0.1)',
          transform: isMobile ? (showSidebar ? 'translateX(0)' : 'translateX(-100%)') : 'none',
          transition: 'transform 0.3s ease-in-out',
          zIndex: 1000
        }}>
          <img src={myImage} alt="Logo" style={{ width: '100%', marginBottom: '30px' }} />
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {
              [{ label: 'Profile', path: '/profile' }, { label: 'Settings', path: '/settings' }, { label: 'Books', path: '/books' }]
                .concat(user.adminType?.toLowerCase() === 'admin' ? [{ label: 'Admins', path: '/admins' }] : [])
                .map(link => (
                  <a
                    key={link.path}
                    href={link.path}
                    onClick={() => isMobile && setShowSidebar(false)}
                    style={{
                      padding: '10px 15px',
                      borderLeft: isActive(link.path) ? '4px solid #981D16' : '4px solid transparent',
                      backgroundColor: isActive(link.path) ? '#fff' : 'transparent',
                      textDecoration: 'none',
                      color: '#051522',
                      fontWeight: isActive(link.path) ? 'bold' : 'normal',
                      transition: 'all 0.2s ease-in-out'
                    }}
                  >
                    {link.label}
                  </a>
                ))
            }
          </nav>
        </div>

        {/* Profile box container */}
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          paddingTop: '30px',
          paddingBottom: '30px',
          paddingLeft: isMobile ? '15px' : '30px',
          paddingRight: isMobile ? '15px' : '30px',
          backgroundColor: '#FFFDF6',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '900px',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            boxShadow: isMobile ? '4px 0 12px rgba(0,0,0,0.2)' : '2px 0 5px rgba(0,0,0,0.1)',
            padding: '30px',
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            gap: '30px',
          }}>
            {/* Left Profile Picture Section */}
            <div style={{
              flex: isMobile ? 'none' : '0 0 260px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-start',
            }}>
              <img
                src={newPicture || user.profile_picture || defaultpic}
                alt="Profile"
                style={{
                  width: '260px',
                  height: '260px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  marginBottom: '10px'
                }}
              />
              <input 
                type="file" 
                name="picture" 
                onChange={handleProfilePictureChange} 
                accept="image/*" 
                id="file-input"
                style={{ display: 'none' }} 
              />
              <label htmlFor="file-input" style={fileInputBtn}>Change Profile</label>
              {preview && (
                <button
                  type="button"
                  onClick={() => {
                    setPreview(null);
                    setFile(null);
                    setNewPicture(null);
                  }}
                  style={{
                    marginTop: '10px',
                    padding: '6px 12px',
                    backgroundColor: '#ccc',
                    color: '#000',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.9rem'
                  }}
                >
                  Cancel
                </button>
              )}
            </div>

            {/* Right Personal Information Section */}
            <div style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-start',
              width: '100%',
            }}>
              <h1 style={{ 
                color: '#051522', 
                fontFamily: 'Funnel', 
                marginBottom: '20px', 
                textAlign: isMobile ? 'center' : 'left' 
              }}>Settings</h1>

              <label style={{ fontFamily: 'Funnel', fontWeight: 500 }}>Name of Admin</label>
              <input
                type="text"
                placeholder="Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onFocus={() => setFocusedField('newName')}
                onBlur={() => setFocusedField(null)}
                style={getInputStyle('newName')}
              />
              <label style={{ fontFamily: 'Funnel', fontWeight: 500 }}>Email</label>
              <input
                type="email"
                placeholder="Email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                onFocus={() => setFocusedField('newEmail')}
                onBlur={() => setFocusedField(null)}
                style={getInputStyle('newEmail')}
              />
              <label style={{ fontFamily: 'Funnel', fontWeight: 500 }}>Admin Type</label>
              <input
                type="text"
                placeholder="Admin Type"
                value={user.adminType}
                style={getInputStyle('adminType')}
                disabled
              />
              <label style={{ fontFamily: 'Funnel', fontWeight: 500 }}>Position</label>
              <input
                type="text"
                placeholder="Position"
                value={user.position}
                style={getInputStyle('position')}
                disabled
              />
              <label style={{ fontFamily: 'Funnel', fontWeight: 500 }}>Current Password</label>
              <input
                type="password"
                placeholder="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                onFocus={() => setFocusedField('currentPassword')}
                onBlur={() => setFocusedField(null)}
                style={getInputStyle('currentPassword')}
              />
              <label style={{ fontFamily: 'Funnel', fontWeight: 500 }}>Password</label>
              <input
                type="password"
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                onFocus={() => setFocusedField('newPassword')}
                onBlur={() => setFocusedField(null)}
                style={getInputStyle('newPassword')}
              />
              <div style={{
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                justifyContent: isMobile ? 'center' : 'space-between',
                alignItems: isMobile ? 'stretch' : 'center',
                marginTop: '20px',
                gap: '10px'
              }}>
                <button onClick={() => setShowSaveConfirmation(true)} style={{
                  ...saveBtn,
                  width: isMobile ? '100%' : 'auto',
                  opacity: loading ? 0.7 : 1,
                  pointerEvents: loading ? 'none' : 'auto'
                }} disabled={loading}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button onClick={() => setShowLogoutConfirmation(true)} style={{
                  backgroundColor: '#981D16',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '10px 20px',
                  cursor: 'pointer',
                  fontSize: '0.95rem',
                  width: isMobile ? '100%' : 'auto',
                  fontFamily: 'Proxima, sans-serif',
                  opacity: loading ? 0.7 : 1,
                  pointerEvents: loading ? 'none' : 'auto'
                }} disabled={loading}>
                  Log Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer style={{
        width: '100%',
        padding: '20px',
        backgroundColor: '#051522',
        color: '#EEEEEE',
        textAlign: 'center',
        fontSize: '0.9rem',
        marginTop: 'auto'
      }}>
        <p style={{ margin: 0 }}>© 2025 Paginas Prime Publishing Corporation. All rights reserved.</p>
      </footer>

      {/* Save Confirmation Modal */}
      {showSaveConfirmation && (
        <div style={{
          position: 'fixed',
          top: '0',
          left: '0',
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#fff',
            padding: '20px',
            borderRadius: '8px',
            width: '300px',
            textAlign: 'center',
            animation: 'fadeScale 0.3s ease-in-out'
          }}>
            <h3>Are you sure you want to save changes?</h3>
            <button onClick={handleSaveChanges} style={{
              backgroundColor: '#981D16',
              color: '#fff',
              padding: '10px 20px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              margin: '10px'
            }}>Yes, Save</button>
            <button onClick={() => setShowSaveConfirmation(false)} style={{
              backgroundColor: '#ccc',
              color: '#fff',
              padding: '10px 20px',
              border: 'none',
              cursor: 'pointer',
              borderRadius: '6px',
              margin: '10px'
            }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirmation && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 2000,
          fontFamily: 'Proxima, sans-serif'
        }}>
          <div style={{
            backgroundColor: '#fff',
            padding: '30px',
            borderRadius: '12px',
            boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
            textAlign: 'center',
            width: '100%',
            maxWidth: '400px',
            margin: '0 20px',
            animation: 'fadeScale 0.3s ease-in-out'
          }}>
            <h2 style={{ marginBottom: '15px', fontFamily: 'Funnel', color: '#051522' }}>Confirm Logout</h2>
            <p style={{ marginBottom: '25px' }}>Are you sure you want to log out?</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
              <button onClick={handleLogout} style={{
                backgroundColor: '#981D16',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '10px 20px',
                cursor: 'pointer',
                fontFamily: 'Proxima, sans-serif'
              }}>Yes, Logout</button>
              <button onClick={() => setShowLogoutConfirmation(false)} style={{
                backgroundColor: '#981D16',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '10px 20px',
                cursor: 'pointer',
                fontFamily: 'Proxima, sans-serif'
              }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {message && (
        <div style={{
          position: 'fixed',
          top: '0',
          left: '0',
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#fff',
            padding: '30px',
            borderRadius: '12px',
            boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
            textAlign: 'center',
            width: '100%',
            maxWidth: '300px',
            margin: '0 20px',
            animation: 'fadeScale 0.3s ease-in-out'
          }}>
            <p style={{ marginBottom: '25px' }}>{message}</p>
            <button onClick={() => setMessage('')} style={{
              backgroundColor: '#981D16',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontFamily: 'Proxima, sans-serif',
              padding: '10px 20px',
              cursor: 'pointer'
            }}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* Disabled Modal */}
      {showDisabledModal && (
        <div style={modalOverlayStyle}>
          <div style={modalConfimation}>
            <h3 style={{ fontFamily: 'Funnel', color: '#051522', marginBottom: '20px' }}>
              Your account has been disabled.
            </h3>
            <p style={{ fontFamily: 'Proxima, sans-serif', marginBottom: '20px' }}>
              You will be logged out. Please contact your administrator for more information.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px' }}>
              <button
                style={confirmBtn}
                onClick={handleDisabledModalOk}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast */}
      {showSuccessToast && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: '#4BB543',
          color: 'white',
          padding: '12px 20px',
          borderRadius: '8px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
          zIndex: 3000,
          fontSize: '0.95rem'
        }}>
          Profile updated successfully
        </div>
      )}
    </div>
  );
}

const saveBtn = {
  padding: '10px 20px',
  backgroundColor: '#981D16',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontFamily: 'Funnel, sans-serif',
  cursor: 'pointer',
  fontSize: '1rem',
  minWidth: '120px',
};

const fileInputBtn = {
  padding: '10px 20px',
  backgroundColor: '#981D16',
  color: '#fff',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '1rem',
  textAlign: 'center',
  display: 'inline-block',
  marginTop: '10px',
  transition: 'background-color 0.3s ease',
  width: '260px',
};

const modalConfimation = {
  backgroundColor: '#fff',
  borderRadius: '12px',
  maxWidth: '350px',
  width: '100%',
  boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
  padding: '30px',
  maxHeight: '90vh',
  overflowY: 'auto',
  fontFamily: 'Proxima, sans-serif'
};

const modalOverlayStyle = {
  position: 'fixed',
  top: 0, left: 0,
  width: '100vw',
  height: '100vh',
  backgroundColor: 'rgba(0,0,0,0.5)',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  zIndex: 2000
};

const confirmBtn = {
  backgroundColor: '#981D16',
  color: '#fff',
  border: 'none',
  borderRadius: '6px',
  padding: '10px 20px',
  cursor: 'pointer'
};

export default Settings;


