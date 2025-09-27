import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import myImage from "../media/logo-nobg.png";
import defaultpic from "../media/defaultpic.png";
import { signOut } from 'firebase/auth';

const useWindowWidth = () => {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return width;
};

function Profile() {
  const [user, setUser ] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const width = useWindowWidth();
  const isMobile = width <= 768;
  const [showDisabledModal, setShowDisabledModal] = useState(false);


useEffect(() => {
  let unsubscribeDoc = null;

  const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser ) => {
    if (firebaseUser ) {
      const adminRef = doc(db, 'admins', firebaseUser .uid);

      unsubscribeDoc = onSnapshot(adminRef, (docSnap) => {
        if (docSnap.exists()) {
          const userData = docSnap.data();
          setUser (userData);

          // Check if the user is disabled
          if (userData.disabled) {
            setShowDisabledModal(true);
          }
        } else {
          console.error('Admin document not found.');
          setUser (null);
        }
      });
    } else {
      navigate('/login');
    }
  });


  return () => {
    unsubscribeAuth();
    if (unsubscribeDoc) unsubscribeDoc();
  };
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


  const isActive = (path) => location.pathname === path;

  if (!user) return null;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
      backgroundColor: '#FFFDF6',
      fontFamily: 'Proxima',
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
          boxShadow: '2px 0 5px rgba(0,0,0,0. 1)',
          transform: isMobile ? (showSidebar ? 'translateX(0)' : 'translateX(-100%)') : 'none',
          transition: 'transform 0.3s ease-in-out',
          zIndex: 1000
        }}>
          <img src={myImage} alt="Logo" style={{ width: '100%', marginBottom: '30px' }} />
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[{ label: 'Profile', path: '/profile' }, { label: 'Settings', path: '/settings' }, { label: 'Books', path: '/books' }]
              .concat(user.adminType === 'Admin' ? [{ label: 'Admins', path: '/admins' }] : [])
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
              ))}
          </nav>
        </div>

        {/* Profile Content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{
            flex: 1,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '30px 20px',
            backgroundColor: '#FFFDF6'
          }}>
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              boxShadow: isMobile ? '4px 0 12px rgba(0,0,0,0.2)' : '2px 0 5px rgba(0,0,0,0.1)',
              padding: '30px',
              maxWidth: '600px',
              width: '100%',
              textAlign: 'center'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <img
                  src={user.profile_picture || defaultpic}
                  alt="Profile"
                  style={{
                    width: '260px',
                    height: '260px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    marginBottom: '10px'
                  }}
                />
              </div>

              <h1 style={{ color: '#051522ff', fontFamily: 'Funnel', marginBottom: '20px' }}>
                Welcome, {user.name}
              </h1>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Admin Type:</strong> {user.adminType}</p>
              <p><strong>Position:</strong> {user.position}</p>
              <p><strong>Password:</strong> (Hidden for security)</p>
            </div>
          </div>
        </div>
      </div>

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
    </div>
  );

  
}


const modalOverlayStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100vw',
  height: '100vh',
  backgroundColor: 'rgba(0,0,0,0.35)',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  zIndex: 2000,
  padding: '15px', // acts as margin for modal on all sides
  overflowY: 'auto',
  boxSizing: 'border-box',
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


const confirmBtn = {
  backgroundColor: '#981D16',
  color: '#fff',
  border: 'none',
  borderRadius: '6px',
  padding: '10px 20px',
  cursor: 'pointer',
  fontFamily: 'Funnel, sans-serif',
  fontSize: '1rem',
  minWidth: '80px',
  transition: 'background-color 0.3s ease',
};

export default Profile;