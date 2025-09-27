import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { db, auth } from '../firebase'; // Ensure you import auth
import { collection, addDoc, deleteDoc, getDocs, updateDoc, doc, query, where, or } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth'; // Import this for auth state
import myImage from "../media/logo-nobg.png";
import { FaEdit, FaTrash } from 'react-icons/fa';
import { onSnapshot } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

const Admins = () => {
  const [admins, setAdmins] = useState([]);
  const [newAdmin, setNewAdmin] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    suffix: '',
    email: '',
    password: '',
    adminType: 'Admin',
    disabled: false,
  });
  const [editingAdminId, setEditingAdminId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionConfirm, setActionConfirm] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [userAdminType, setUserAdminType] = useState(null); // State to hold the user's admin type

  const navigate = useNavigate();
  const location = useLocation();

  // Sidebar toggle for mobile
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const isMobile = windowWidth <= 768;
  
 useEffect(() => {
  const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser ) => {
    if (firebaseUser ) {
      const adminRef = doc(db, 'admins', firebaseUser.uid);
      onSnapshot(adminRef, (docSnap) => {
        if (docSnap.exists()) {
          const userData = docSnap.data();
          setUserAdminType(userData.adminType);
          if (userData.disabled) {
            // Show alert prompt before logout and redirection
            window.alert('Your account has been disabled. You will be logged out.');
            signOut(auth)
              .then(() => {
                navigate('/login');
              })
              .catch ((error) => {
                console.error('Error logging out: ', error);
              });
          } else if (userData.adminType !== 'Admin') {
            navigate(-1);
          }
        } else {
          console.error('Admin document not found.');
          navigate(-1);
        }
      });
    } else {
      navigate('/login');
    }
  });
  return () => unsubscribeAuth();
}, [navigate]);


  useEffect(() => {
  const fetchAdmins = async () => {
    try {
      const adminsCollection = collection(db, 'admins');

      // Create a query for adminType "Admin" OR "Sub-Admin"
      const q = query(
        adminsCollection,
        or(
          where('adminType', '==', 'Admin'),
          where('adminType', '==', 'Sub-Admin')
        )
      );

      const adminSnapshot = await getDocs(q);
      const adminList = adminSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAdmins(adminList);
    } catch (error) {
      console.error("Error fetching admins: ", error);
    }
  };
  fetchAdmins();
}, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setNewAdmin({ ...newAdmin, [name]: type === 'checkbox' ? checked : value });
  };

  const openModal = () => {
    setModalOpen(true);
    setShowSidebar(false);
    setMessage('');
  };

  const closeModal = () => {
    setModalOpen(false);
    setNewAdmin({
      firstName: '',
      lastName: '',
      middleName: '',
      suffix: '',
      email: '',
      password: '',
      adminType: 'Admin',
      position: '',
      disabled: false,
    });
    setEditingAdminId(null);
    setMessage('');
    setLoading(false);
    setActionConfirm(null);
  };

  const handleEditAdmin = (id) => {
    const adminToEdit = admins.find(admin => admin.id === id);
    setNewAdmin({ ...adminToEdit, password: '' }); // Clear password for security; if want to edit, can enter new one
    setEditingAdminId(id);
    openModal();
  };

  const performAddAdmin = async () => {
    setLoading(true);
    setMessage('');
    try {
      const adminData = { ...newAdmin };
      // For security, if password is empty when editing, don't update password
      if (adminData.password === '') delete adminData.password;
      const docRef = await addDoc(collection(db, 'admins'), adminData);
      setAdmins(prev => [...prev, { ...adminData, id: docRef.id }]);
      setMessage('Admin added successfully!');
      closeModal();
    } catch (error) {
      setMessage('Failed to add admin. Please try again.');
    }
    setLoading(false);
    setActionConfirm(null);
  };

  const performUpdateAdmin = async () => {
    if (!editingAdminId) return;
    setLoading(true);
    setMessage('');
    try {
      const adminRef = doc(db, 'admins', editingAdminId);
      const adminData = { ...newAdmin };
      if (adminData.password === '') delete adminData.password; // Do not overwrite password if blank
      await updateDoc(adminRef, adminData);
      setAdmins(prev => prev.map(admin => (admin.id === editingAdminId ? { ...admin, ...adminData } : admin)));
      setMessage('Admin updated successfully!');
      closeModal();
    } catch (error) {
      setMessage('Failed to update admin. Please try again.');
    }
    setLoading(false);
    setActionConfirm(null);
  };

  const handleDeleteAdminConfirmed = async () => {
    if (!deleteConfirm) return;
    setLoading(true);
    try {
      await deleteDoc(doc(db, 'admins', deleteConfirm));
      setAdmins(prev => prev.filter(admin => admin.id !== deleteConfirm));
      setDeleteConfirm(null);
      if (editingAdminId === deleteConfirm) {
        closeModal();
      }
    } catch (error) {
      setMessage('Failed to delete admin. Please try again.');
    }
    setLoading(false);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div style={containerStyle}>
      {/* Top Bar */}
      <div style={topBarStyle}>
        {isMobile && (
          <button onClick={() => setShowSidebar(!showSidebar)} style={menuButton} aria-label="Toggle menu">
            ☰
          </button>
        )}
        <h2 style={titleStyle}>Admin Management</h2>
      </div>

      <div style={mainContentStyle}>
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
              zIndex: 900,
            }}
          />
        )}

        {/* Sidebar */}
        <div
          style={{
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
            zIndex: 1000,
            fontFamily: 'Proxima, sans-serif',
          }}
        >
          <img src={myImage} alt="Logo" style={{ width: '100%', marginBottom: '30px' }} />
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[{ label: 'Profile', path: '/profile' }, { label: 'Settings', path: '/settings' }, { label: 'Books', path: '/books' }, { label: 'Admins', path: '/admins' }]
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
                    transition: 'all 0.2s ease-in-out',
                    fontFamily: 'Funnel, sans-serif',
                    fontSize: '1rem',
                  }}
                >
                  {link.label}
                </a>
              ))}
          </nav>
        </div>

        {/* Main Content */}
        <div style={{ ...contentStyle, paddingLeft: isMobile ? '15px' : '30px', paddingRight: isMobile ? '15px' : '30px' }}>
          <div style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                setEditingAdminId(null);
                setNewAdmin({
                  firstName: '',
                  lastName: '',
                  middleName: '',
                  suffix: '',
                  email: '',
                  password: '',
                  adminType: 'Admin',
                  position: '',
                  disabled: false,
                });
                setMessage('');
                openModal();
              }}
              style={{ ...saveBtn, padding: '10px 30px', fontSize: '1rem' }}
            >
              Add New Admin
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  {['First Name', 'Last Name', 'Middle Name', 'Suffix', 'email', 'Admin Type', 'Position', 'Disabled', 'Actions'].map((header) => (
                    <th key={header} style={tableHeader}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {admins.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '20px', color: '#666', fontFamily: 'Proxima' }}>
                      No admins found.
                    </td>
                  </tr>
                ) : (
                  admins.map(admin => (
                    <tr key={admin.id}>
                      <td style={tableCell}>{admin.firstName}</td>
                      <td style={tableCell}>{admin.lastName}</td>
                      <td style={tableCell}>{admin.middleName}</td>
                      <td style={tableCell}>{admin.suffix}</td>
                      <td style={tableCell}>{admin.email}</td>
                      <td style={tableCell}>{admin.adminType}</td>
                      <td style={tableCell}>{admin.position}</td>
                      <td style={tableCell}>{admin.disabled ? 'Yes' : 'No'}</td>
                      <td style={tableCell}>
                        {isMobile ? (
                          <>
                            <button onClick={() => handleEditAdmin(admin.id)} style={{ ...editBtn, ...actionBtn }} title="Edit">
                              <FaEdit />
                            </button>
                            <button onClick={() => setDeleteConfirm(admin.id)} style={{ ...deleteBtn, ...actionBtn }} title="Remove">
                              <FaTrash />
                            </button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => handleEditAdmin(admin.id)} style={actionBtn}>Edit</button>
                            <button onClick={() => setDeleteConfirm(admin.id)} style={actionBtn}>Remove</button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer style={footerStyle}>
        <p style={{ margin: 0 }}>© 2025 Paginas Prime Publishing Corporation. All rights reserved.</p>
      </footer>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <h2 style={{ color: '#051522', fontFamily: 'Funnel', marginBottom: '20px' }}>
              {editingAdminId ? 'Edit Admin' : 'Add New Admin'}
            </h2>

            {message && <div style={messageBoxStyle}>{message}</div>}

            <form
              onSubmit={e => {
                e.preventDefault();
                setActionConfirm(editingAdminId ? 'update' : 'add');
              }}
              style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '20px', flexWrap: 'nowrap' }}
            >
              <div style={{ flex: 1, minWidth: '280px' }}>
                <label htmlFor="firstName" style={formLabel}>First Name</label>
                <input type="text" id="firstName" name="firstName" value={newAdmin.firstName} onChange={handleInputChange} style={inputStyle} required />

                <label htmlFor="lastName" style={formLabel}>Last Name</label>
                <input type="text" id="lastName" name="lastName" value={newAdmin.lastName} onChange={handleInputChange} style={inputStyle} required />

                <label htmlFor="middleName" style={formLabel}>Middle Name</label>
                <input type="text" id="middleName" name="middleName" value={newAdmin.middleName} onChange={handleInputChange} style={inputStyle} />

                <label htmlFor="suffix" style={formLabel}>Suffix</label>
                <input type="text" id="suffix" name="suffix" value={newAdmin.suffix} onChange={handleInputChange} style={inputStyle} />

                <label htmlFor="email" style={formLabel}>email</label>
                <input type="email" id="email" name="email" value={newAdmin.email} onChange={handleInputChange} style={inputStyle} required />

                <label htmlFor="password" style={formLabel}>
                  Password {editingAdminId ? '(Leave blank to keep current)' : ''}
                </label>
                <input type="password" id="password" name="password" value={newAdmin.password} onChange={handleInputChange} style={inputStyle} required={!editingAdminId} />

                <label htmlFor="adminType" style={formLabel}>Admin Type</label>
                <select id="adminType" name="adminType" value={newAdmin.adminType} onChange={handleInputChange} style={inputStyle}>
                  <option value="Admin">Admin</option>
                  <option value="Sub-Admin">Sub-Admin</option>
                </select>

                <label htmlFor="position" style={formLabel}>Position</label>
                <input type="text" id="position" name="position" value={newAdmin.position} onChange={handleInputChange} style={inputStyle} required />

                <label htmlFor="disabled" style={{ display: 'flex', alignItems: 'center', marginTop: '12px', fontFamily: 'Funnel, sans-serif', fontWeight: '600', color: '#051522' }}>
                  <input
                    type="checkbox"
                    id="disabled"
                    name="disabled"
                    checked={newAdmin.disabled}
                    onChange={handleInputChange}
                    style={{ marginRight: '10px' }}
                  />
                  Disabled (Cannot login)
                </label>

                <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                  <button type="submit" disabled={loading} style={saveBtn}>
                    {loading ? (editingAdminId ? 'Updating...' : 'Adding...') : (editingAdminId ? 'Update Admin' : 'Add Admin')}
                  </button>
                  <button type="button" onClick={closeModal} style={cancelBtn}>
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {actionConfirm && (
        <div style={modalOverlayStyle}>
          <div style={modalConfimation}>
            <h3 style={{ fontFamily: 'Funnel', color: '#051522', marginBottom: '20px' }}>
              {actionConfirm === 'add'
                ? 'Are you sure you want to add this admin?'
                : 'Are you sure you want to update this admin?'}
            </h3>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px' }}>
              <button
                style={confirmBtn}
                onClick={() => {
                  if (actionConfirm === 'add') performAddAdmin();
                  else if (actionConfirm === 'update') performUpdateAdmin();
                }}
                disabled={loading}
              >
                Yes
              </button>
              <button
                style={cancelBtn}
                onClick={() => setActionConfirm(null)}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div style={modalOverlayStyle}>
          <div style={modalConfimation}>
            <h3 style={{ fontFamily: 'Funnel', color: '#051522', marginBottom: '20px' }}>
              Are you sure you want to delete this admin?
            </h3>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px' }}>
              <button
                style={confirmBtn}
                onClick={handleDeleteAdminConfirmed}
                disabled={loading}
              >
                Yes
              </button>
              <button
                style={cancelBtn}
                onClick={() => setDeleteConfirm(null)}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* Reused styles from your Books component with the same styling */
const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
  backgroundColor: '#FFFDF6',
  fontFamily: 'Proxima, sans-serif',
  overflowX: 'hidden',
};

const topBarStyle = {
  backgroundColor: '#FAF6E9',
  padding: '15px 20px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  borderBottom: '1px solid #ddd',
};

const titleStyle = {
  margin: 0,
  fontFamily: 'Funnel, sans-serif',
  color: '#051522',
  fontSize: '1.5rem',
};

const menuButton = {
  fontSize: '1.5rem',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: '#051522',
  fontWeight: 'bold',
};

const mainContentStyle = {
  display: 'flex',
  flex: '1 0 auto',
  flexDirection: 'row',
  backgroundColor: '#FFFDF6',
};

const contentStyle = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  overflowY: 'auto',
  paddingLeft: '30px',
  paddingRight: '30px',
  fontFamily: 'Proxima, sans-serif',
  marginTop: '20px',
};

const messageBoxStyle = {
  backgroundColor: '#f0f4f8',
  border: '1px solid #981D16',
  color: '#981D16',
  padding: '12px 20px',
  borderRadius: '6px',
  marginBottom: '15px',
  fontFamily: 'Funnel, sans-serif',
  fontSize: '1rem',
  textAlign: 'center',
};

const inputStyle = {
  padding: '10px 12px',
  borderRadius: 6,
  border: '1px solid #ccc',
  fontSize: '1rem',
  outline: 'none',
  boxSizing: 'border-box',
  width: '100%',
  marginBottom: '15px',
  fontFamily: 'Proxima, sans-serif',
};

const saveBtn = {
  padding: '10px 20px',
  backgroundColor: '#981D16',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontFamily: 'Funnel, sans-serif',
  cursor: 'pointer',
  fontSize: '1rem',
  display: 'inline-block',
  minWidth: '120px',
  transition: 'background-color 0.25s ease',
};

const cancelBtn = {
  padding: '10px 20px',
  backgroundColor: '#ccc',
  color: '#000',
  border: 'none',
  borderRadius: 6,
  fontFamily: 'Funnel, sans-serif',
  cursor: 'pointer',
  fontSize: '1rem',
  display: 'inline-block',
  minWidth: '120px',
  transition: 'background-color 0.25s ease',
};

const actionBtn = {
  padding: '6px 12px',
  backgroundColor: '#444',
  color: '#fff',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '0.9rem',
  marginRight: '5px',
  fontFamily: 'Funnel, sans-serif',
  marginBottom: '6px',
};

const editBtn = {
  backgroundColor: '#1976d2', // blue
};

const deleteBtn = {
  backgroundColor: '#d32f2f', // red
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  marginTop: '10px',
  fontFamily: 'Funnel, sans-serif',
  minWidth: '600px',
  fontSize: '0.85rem',
};

const tableHeader = {
  borderBottom: '2px solid #981D16',
  padding: '10px',
  textAlign: 'left',
  fontFamily: 'Funnel, sans-serif',
  color: '#051522',
  whiteSpace: 'nowrap',
};

const tableCell = {
  padding: '10px',
  borderBottom: '1px solid #ddd',
  verticalAlign: 'middle',
  wordBreak: 'break-word',
};

const footerStyle = {
  width: '100%',
  padding: '20px',
  backgroundColor: '#051522',
  color: '#EEEEEE',
  textAlign: 'center',
  fontSize: '0.9rem',
  marginTop: 'auto',
  fontFamily: 'Proxima, sans-serif',
};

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
  padding: '15px',
  overflowY: 'auto',
  boxSizing: 'border-box',
};

const modalContentStyle = {
  backgroundColor: '#fff',
  borderRadius: '12px',
  width: '100%',
  maxWidth: '600px',
  minWidth: '300px',
  boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
  padding: '30px',
  boxSizing: 'border-box',
  maxHeight: '90vh',
  overflowY: 'auto',
  fontFamily: 'Proxima, sans-serif',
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
  fontFamily: 'Proxima, sans-serif',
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

const formLabel = {
  fontWeight: '600',
  color: '#051522',
  marginBottom: '6px',
  display: 'inline-block',
  fontFamily: 'Funnel, sans-serif',
};

export default Admins;

