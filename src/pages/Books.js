import { useEffect, useState, forwardRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { db, storage } from '../firebase';
import { collection, addDoc, deleteDoc, getDocs, updateDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import myImage from "../media/logo-nobg.png";
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { FaRegCalendarAlt, FaEdit, FaTrash } from 'react-icons/fa';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';
import { onSnapshot } from 'firebase/firestore';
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

function Books() {
  const [books, setBooks] = useState([]);
  const [filteredBooks, setFilteredBooks] = useState([]);
  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    description: '',
    price: '',
    stock: '',
    categories: [],
    publishingDate: null,
    coverImageUrls: [],
  });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [message, setMessage] = useState(''); 
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionConfirm, setActionConfirm] = useState(null);
  const [editingBookId, setEditingBookId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [zoomImage, setZoomImage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [allCategories, setAllCategories] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showDisabledModal, setShowDisabledModal] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [booksPerPage] = useState(20); // Change this to 30 if needed
  const [sortCriteria, setSortCriteria] = useState('title'); // Default sort by title
  const [sortOrder, setSortOrder] = useState('asc'); // Default sort order

  const width = useWindowWidth();
  const isMobile = width <= 768;
  const navigate = useNavigate();
  const location = useLocation();

   const [user, setUser ] = useState({});

  useEffect(() => {
    let unsubscribeDoc = null;
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const adminRef = doc(db, 'admins', firebaseUser.uid);
        unsubscribeDoc = onSnapshot(adminRef, (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data();
            setUser(userData);
            // Show disable modal if user disabled
            if (userData.disabled) {
              setShowDisabledModal(true);
            }
          } else {
            console.error('Admin document not found.');
            setUser(null);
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



  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const booksCollection = collection(db, 'books');
        const bookSnapshot = await getDocs(booksCollection);
        const bookList = bookSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setBooks(bookList);
        setFilteredBooks(bookList);
      } catch {
        // silent error
      }
    };
    fetchBooks();
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredBooks(books);
      return;
    }
    const lowerSearch = searchTerm.toLowerCase();
    setFilteredBooks(
      books.filter(book =>
        (book.title && book.title.toLowerCase().includes(lowerSearch)) ||
        (book.author && book.author.toLowerCase().includes(lowerSearch))
      )
    );
  }, [searchTerm, books]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const categoriesCollection = collection(db, 'categories');
        const categorySnapshot = await getDocs(categoriesCollection);
        const categoryList = categorySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllCategories(categoryList);
      } catch (error) {
        console.error("Error fetching categories: ", error);
      }
    };
    fetchCategories();
  }, []);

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

  const handleCategoryChange = (e) => {
    const { options } = e.target;
    const selectedCategories = [];
    for (let i = 0; i < options.length; i++) {
      if (options[i].selected) {
        selectedCategories.push(options[i].value);
      }
    }
    setNewBook({ ...newBook, categories: selectedCategories });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewBook({ ...newBook, [name]: value });
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length) {
      setFiles(prevFiles => [...prevFiles, ...selectedFiles.filter(sf => !prevFiles.some(f => f.name === sf.name))]);
    }
  };

  const uploadFilesAndGetUrls = async (files) => {
    const urls = [];
    for (const file of files) {
      const storageRef = ref(storage, `book_covers/${file.name}_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      urls.push(url);
    }
    return urls;
  };

  const performAddBook = async () => {
    setLoading(true);
    setMessage('');
    try {
      let coverImageUrls = [];
      if (files.length) {
        coverImageUrls = await uploadFilesAndGetUrls(files);
      }
      const publishingDateISO = newBook.publishingDate ? newBook.publishingDate.toISOString() : null;
      const bookData = { ...newBook, coverImageUrls, publishingDate: publishingDateISO };
      const docRef = await addDoc(collection(db, 'books'), bookData);
      await updateDoc(docRef, { id: docRef.id });
      const newBookWithId = { ...bookData, id: docRef.id };
      setBooks(prev => [...prev, newBookWithId]);
      setFilteredBooks(prev => [...prev, newBookWithId]);
      setMessage('Book added successfully!');
      setNewBook(newBookWithId);
      setFiles([]);
      setEditingBookId(docRef.id);
    } catch {
      setMessage('Failed to add book. Please try again.');
    }
    setLoading(false);
    setActionConfirm(null);
  };

  const performUpdateBook = async () => {
    if (!editingBookId) return;
    setLoading(true);
    setMessage('');
    try {
      let updatedCoverImageUrls = [...newBook.coverImageUrls];
      if (files.length) {
        const uploadedUrls = await uploadFilesAndGetUrls(files);
        updatedCoverImageUrls = [...updatedCoverImageUrls, ...uploadedUrls];
      }
      const publishingDateISO = newBook.publishingDate ? newBook.publishingDate.toISOString() : null;
      const updatedBook = { ...newBook, coverImageUrls: updatedCoverImageUrls, publishingDate: publishingDateISO };
      const bookRef = doc(db, 'books', editingBookId);
      await updateDoc(bookRef, updatedBook);
      setBooks(prev => prev.map(book => (book.id === editingBookId ? { ...updatedBook, id: editingBookId } : book)));
      setFilteredBooks(prev => prev.map(book => (book.id === editingBookId ? { ...updatedBook, id: editingBookId } : book)));
      setMessage('Book updated successfully!');
      setNewBook(updatedBook);
      setFiles([]);
    } catch {
      setMessage('Failed to update book. Please try again.');
    }
    setLoading(false);
    setActionConfirm(null);
  };

  const handleDeleteBookConfirmed = async () => {
    if (!deleteConfirm) return;
    setLoading(true);
    try {
      await deleteDoc(doc(db, 'books', deleteConfirm));
      setBooks(prev => prev.filter(book => book.id !== deleteConfirm));
      setFilteredBooks(prev => prev.filter(book => book.id !== deleteConfirm));
      setDeleteConfirm(null);
      if (editingBookId === deleteConfirm) {
        closeModal();
      }
    } catch {
      setMessage('Failed to delete book. Please try again.');
    }
    setLoading(false);
  };

  const handleEditBook = (id) => {
    const bookToEdit = books.find(book => book.id === id);
    let pubDate = null;
    if (bookToEdit.publishingDate) {
      pubDate = new Date(bookToEdit.publishingDate);
    }
    setNewBook({
      title: bookToEdit.title || '',
      author: bookToEdit.author || '',
      description: bookToEdit.description || '',
      price: bookToEdit.price || '',
      stock: bookToEdit.stock || '',
      publishingDate: pubDate,
      categories: bookToEdit.categories || [],
      coverImageUrls: bookToEdit.coverImageUrls || [],
    });
    setFiles([]);
    setEditingBookId(id);
    setMessage('');
    openModal();
  };

  const removeCoverImage = (url) => {
    setNewBook({
      ...newBook,
      coverImageUrls: newBook.coverImageUrls.filter(u => u !== url),
    });
  };

  const removeSelectedFile = (name) => {
    setFiles(files.filter(f => f.name !== name));
  };

  const isActive = (path) => location.pathname === path;

  const openModal = () => {
    setModalOpen(true);
    setShowSidebar(false);
  };

  const closeModal = () => {
    setModalOpen(false);
    setNewBook({
      title: '',
      author: '',
      description: '',
      price: '',
      stock: '',
      publishingDate: null,
      categories: [],
      coverImageUrls: [],
    });
    setFiles([]);
    setEditingBookId(null);
    setMessage('');
    setLoading(false);
  };

  const openZoom = (src) => {
    setZoomImage(src);
  };

  const closeZoom = () => {
    setZoomImage(null);
  };

  const handleSortChange = (criteria) => {
  if (sortCriteria === criteria) {
    // If the same criteria is clicked, toggle the sort order
    setSortOrder(prevOrder => (prevOrder === 'asc' ? 'desc' : 'asc'));
  } else {
    // If a different criteria is clicked, set it and default to ascending
    setSortCriteria(criteria);
    setSortOrder('asc');
  }
};


  const toggleSortOrder = () => {
    setSortOrder(prevOrder => (prevOrder === 'asc' ? 'desc' : 'asc'));
  };

  const sortedBooks = [...filteredBooks].sort((a, b) => {
  const aValue = a[sortCriteria];
  const bValue = b[sortCriteria];
  if (sortOrder === 'asc') {
    return aValue < bValue ? -1 : 1;
  } else {
    return aValue > bValue ? -1 : 1;
  }
});


  const indexOfLastBook = currentPage * booksPerPage;
  const indexOfFirstBook = indexOfLastBook - booksPerPage;
  const currentBooks = sortedBooks.slice(indexOfFirstBook, indexOfLastBook);

  const totalPages = Math.ceil(sortedBooks.length / booksPerPage);
// Custom Date Input for DatePicker with inline styles

const CustomDateInput = forwardRef(({ value, onClick }, ref) => (
  <div
    onClick={onClick}
    ref={ref}
    style={{
      display: 'flex',
      alignItems: 'center',
      border: '1px solid #ccc',
      borderRadius: '8px',
      padding: '8px 12px',
      cursor: 'pointer',
      backgroundColor: '#fff',
      minWidth: '150px',
      userSelect: 'none',
      fontFamily: 'Proxima, sans-serif',
      fontSize: '1rem',
      color: value ? '#051522' : '#999'
    }}
    tabIndex={0}
    onKeyDown={e => {
      if(e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick();
      }
    }}
    aria-label="Select publishing date"
    role="button"
  >
    <span style={{ flex: 1 }}>{value || 'DD/MM/YY'}</span>
    <FaRegCalendarAlt style={{   color: '#981D16', marginLeft: '8px', fontSize: '1.25rem' }} />
  </div>
));

  return (
    <div style={containerStyle}>
      <div style={topBarStyle}>
        {isMobile && (
          <button onClick={() => setShowSidebar(!showSidebar)} style={menuButton}>☰</button>
        )}
        <h2 style={titleStyle}>Book Management</h2>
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

        <div style={{ ...contentStyle, paddingLeft: isMobile ? '15px' : '30px', paddingRight: isMobile ? '15px' : '30px' }}>
          <div style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button onClick={() => { setEditingBookId(null); setNewBook({
              title: '',
              author: '',
              description: '',
              price: '',
              stock: '',
              publishingDate: null,
              categories: [],
              coverImageUrls: [],
            }); setFiles([]); setMessage(''); openModal(); }} style={{ ...saveBtn, padding: '10px 30px', fontSize: '1rem' }}>
              Add New Book
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input
                type="text"
                placeholder="Search by title or author"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{ ...inputStyle, width: isMobile ? '140px' : '250px', margin: 0 }}
              />
              <button onClick={() => { }} style={{ ...saveBtn, padding: '8px 15px', fontSize: '0.95rem' }}>
                Search
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  {['Title', 'Author', 'Price', 'Stock', 'Publishing Date', 'Categories', 'Actions'].map((header, index) => (
                    <th key={header} style={tableHeader} onClick={() => handleSortChange(header.toLowerCase())}>
                      {header} {sortCriteria === header.toLowerCase() && (sortOrder === 'asc' ? '↑' : '↓')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {currentBooks.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '20px', color: '#666', fontFamily: 'Proxima' }}>
                      No books found.
                    </td>
                  </tr>
                ) : (
                  currentBooks.map(book => (
                    <tr key={book.id}>
                      <td style={tableCell}>{book.title}</td>
                      <td style={tableCell}>{book.author}</td>
                      <td style={tableCell}>₱ {book.price}</td>
                      <td style={tableCell}>{book.stock}</td>
                      <td style={tableCell}>{book.publishingDate ? new Date(book.publishingDate).toLocaleDateString() : 'N/A'}</td>
                      <td style={tableCell}>{book.categories && book.categories.length ? book.categories.join(', ') : 'None'}</td>
                      <td style={tableCell}>
                        {isMobile ? (
                          <>
                            <button onClick={() => handleEditBook(book.id)} style={{ ...editBtn, ...actionBtn }} title="Edit">
                              <FaEdit />
                            </button>
                            <button onClick={() => setDeleteConfirm(book.id)} style={{ ...deleteBtn, ...actionBtn }} title="Remove">
                              <FaTrash />
                            </button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => handleEditBook(book.id)} style={actionBtn}>Edit</button>
                            <button onClick={() => setDeleteConfirm(book.id)} style={actionBtn}>Remove</button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
            <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1} style={saveBtn}>
              Previous
            </button>
            <span>Page {currentPage} of {totalPages}</span>
            <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages} style={saveBtn}>
              Next
            </button>
          </div>
        </div>
      </div>

      <footer style={footerStyle}>
        <p style={{ margin: 0 }}>© 2025 Paginas Prime Publishing Corporation. All rights reserved.</p>
      </footer>

      {modalOpen && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <h2 style={{ color: '#051522', fontFamily: 'Funnel', marginBottom: '20px' }}>
              {editingBookId ? 'Edit Book' : 'Add New Book'}
            </h2>

            {message && <div style={messageBoxStyle}>{message}</div>}

            <div style={{ display : 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '20px', flexWrap: 'nowrap' }}>
              <div style={{ flex: 1, minWidth: '280px' }}>
                <label htmlFor="title" style={{ fontWeight: '600', color: '#051522', marginBottom: '6px', display: 'inline-block', fontFamily: 'Funnel, sans-serif' }}>
                  Title
                </label>
                <input type="text" name="title" placeholder="Title" value={newBook.title} onChange={handleInputChange} style={inputStyle} />
                <label htmlFor="author" style={{ fontWeight: '600', color: '#051522', marginBottom: '6px', display: 'inline-block', fontFamily: 'Funnel, sans-serif' }}>
                  Author
                </label>
                <input type="text" name="author" placeholder="Author" value={newBook.author} onChange={handleInputChange} style={inputStyle} />
                <label htmlFor="description" style={{ fontWeight: '600', color: '#051522', marginBottom: '6px', display: 'inline-block', fontFamily: 'Funnel, sans-serif' }}>
                  Description
                </label>
                <textarea name="description" placeholder="Description" value={newBook.description} onChange={handleInputChange} style={{ ...inputStyle, height: '80px' }} />
                <label htmlFor="publishing" style={{ fontWeight: '600', color: '#051522', marginBottom: '6px', display: 'inline-block', fontFamily: 'Funnel, sans-serif' }}>
                  Publishing Date
                </label>
                <div style={{ marginBottom: '20px', maxWidth: '200px' }}>
                  <DatePicker
                  selected={newBook.publishingDate}
                  onChange={(date) => setNewBook({ ...newBook, publishingDate: date })}
                  dateFormat="dd/MM/yy"
                  placeholderText="DD/MM/YY"
                  popperProps={{
                    modifiers: [
                      {
                        name: 'preventOverflow',
                        options: {
                          boundary: 'viewport',
                        },
                      },
                    ],
                  }}
                  customInput={<CustomDateInput />}
                />
                </div>

                <div style={formGroup}>
                  <label htmlFor="categories" style={formLabel}>
                    Categories (Select one or more)
                  </label>
                  <select
                    id="categories"
                    multiple
                    value={newBook.categories}
                    onChange={handleCategoryChange}
                    style={categorySelect}
                  >
                    {allCategories.map(category => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <label htmlFor="price" style={{ fontWeight: '600', color: '#051522', marginBottom: '6px', display: 'inline-block', fontFamily: 'Funnel, sans-serif' }}>
                  Price
                </label>
                <input type="number" name="price" placeholder="Price" value={newBook.price} onChange={handleInputChange} style={inputStyle} />
                <label htmlFor="stock" style={{ fontWeight: '600', color: '#051522', marginBottom: '6px', display: 'inline-block', fontFamily: 'Funnel, sans-serif' }}>
                  Stock
                </label>
                <input type="number" name="stock" placeholder="Stock" value={newBook.stock} onChange={handleInputChange} style={inputStyle} />

                <div style={{ margin: '10px 0', position: 'relative' }}>
                  <input
                    type="file"
                    id="fileInput"
                    onChange={handleFileChange}
                    multiple
                    accept="image/*"
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="fileInput" style={chooseFileBtn}>Choose Files</label>
                  <span style={{ marginLeft: '10px', fontSize: '0.9rem', color: '#555' }}>
                    {files.length} file{files.length !== 1 ? 's' : ''} selected
                  </span>
                </div>

                <div style={{ marginTop: ' 20px', display: 'flex', gap: '10px' }}>
                  {editingBookId ? (
                    <button onClick={() => setActionConfirm('update')} disabled={loading} style={saveBtn}>
                      {loading ? 'Updating...' : 'Update Book'}
                    </button>
                  ) : (
                    <button onClick={() => setActionConfirm('add')} disabled={loading} style={saveBtn}>
                      {loading ? 'Adding...' : 'Add Book'}
                    </button>
                  )}
                  <button onClick={closeModal} style={cancelBtn} type="button">Cancel</button>
                </div>
              </div>

              <div style={previewImagesContainer}>
                <h3 style={{ fontFamily: 'Funnel, sans-serif', marginBottom: '10px', color: '#051522', }}>Cover Image Preview</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', maxHeight: '60vh', overflowY: 'auto'}}>
                  {newBook.coverImageUrls.map((url, idx) => (
                    <div key={idx} style={{ position: 'relative', cursor: 'pointer', marginTop: '10px'}}>
                      <img
                        src={url}
                        alt={`Cover ${idx + 1}`}
                        style={imagePreviewStyle}
                        onClick={() => openZoom(url)}
                        title="Click to zoom"
                      />
                      <button
                        onClick={() => removeCoverImage(url)}
                        style={removeImageBtn}
                        title="Remove Image"
                        type="button"
                      >×</button>
                    </div>
                  ))}
                  {files.map((file, idx) => (
                    <div key={idx} style={{ position: 'relative', cursor: 'pointer' }}>
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        style={imagePreviewStyle}
                        onClick={() => openZoom(URL.createObjectURL(file))}
                        title="Click to zoom"
                      />
                      <button
                        onClick={() => removeSelectedFile(file.name)}
                        style={removeImageBtn}
                        title="Remove Image"
                        type="button"
                      >×</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

      {zoomImage && (
        <div style={zoomOverlayStyle} onClick={closeZoom} role="dialog" aria-modal="true" tabIndex={-1}>
          <img src={zoomImage} alt="Zoomed cover" style={zoomImageStyle}/>
          <button onClick={closeZoom} style={zoomCloseBtn} aria-label="Close zoomed image">&times;</button>
        </div>
      )}

      {actionConfirm && (
        <div style={modalOverlayStyle}>
          <div style={modalConfimation}>
            <h3 style={{ fontFamily: 'Funnel', color: '#051522', marginBottom: '20px' }}>
              {actionConfirm === 'add'
                ? 'Are you sure you want to add this book?'
                : 'Are you sure you want to update this book?'}
            </h3>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px' }}>
              <button
                style={confirmBtn}
                onClick={() => {
                  if (actionConfirm === 'add') performAddBook();
                  else if (actionConfirm === 'update') performUpdateBook();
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

      {deleteConfirm && (
        <div style={modalOverlayStyle}>
          <div style={modalConfimation}>
            <h3 style={{ fontFamily: 'Funnel', color: '#051522', marginBottom: '20px' }}>
              Are you sure you want to delete this book?
            </h3>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px' }}>
              <button
                style={confirmBtn}
                onClick={handleDeleteBookConfirmed}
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
}

const formGroup = {
  marginBottom: "20px",
  fontFamily: 'Funnel, sans-serif',
};

const formLabel ={
  fontWeight: "600",
  color: "#051522",
  marginBottom: "6px",
  display: "inline-block",
}

const categorySelect = {
  width: "100%",
  height: "120px",
  padding: "10px",
  border: "1px solid #ccc",
  borderRadius: "8px",
  fontFamily: 'Segoe UI, sans-serif',
  fontSize: "14px",
  color: "#051522",
  backgroundColor: "#f9f9f9",
  boxShadow: "inset 0 1px 3px rgba(0, 0, 0, 0.1)",
  transition: "borderColor 0.3s, box-shadow 0.3s",
};

const categorySelectFocus = {
  borderColor: '#4681f4',
  boxShadow: '0 0 0 3px rgba(70, 129, 244, 0.2)',
  outline: 'none',
};


const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
  backgroundColor: '#FFFDF6',
  fontFamily: 'Proxima, sans-serif',
  overflowX: 'hidden'
};

const topBarStyle = {
  backgroundColor: '#FAF6E9',
  padding: '15px 20px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  borderBottom: '1px solid #ddd'
};

const titleStyle = {
  margin: 0,
  fontFamily: 'Funnel, sans-serif',
  color: '#051522',
  fontSize: '1.5rem'
};

const editBtn = {
  backgroundColor: '#1976d2', // blue
};
const deleteBtn = {
  backgroundColor: '#d32f2f', // red
};

const menuButton = {
  fontSize: '1.5rem',
  background: 'none',
  border: 'none',
  cursor: 'pointer'
};

const mainContentStyle = {
  display: 'flex',
  flex: '1 0 auto',
  flexDirection: 'row',
  backgroundColor: '#FFFDF6',
};

const overlayStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100vw',
  height: '100vh',
  backgroundColor: 'rgba(0,0,0,0.3)',
  zIndex: 900
};

const sidebarStyle = {
  height: '100vh',
  width: '220px',
  backgroundColor: '#FAF6E9',
  padding: '20px',
  boxShadow: '2px 0 5px rgba(0,0,0,0.1)',
  transition: 'transform 0.3s ease-in-out',
  zIndex: 1000
};

const logoutBtn = {
  backgroundColor: '#981D16',
  color: '#fff',
  border: 'none',
  borderRadius: '6px',
  padding: '10px 20px',
  cursor: 'pointer',
  fontSize: '0.95rem',
  width: '70%',
  margin: 'auto',
  marginTop: '10%',
  fontFamily: 'Funnel, sans-serif',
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
  textAlign: 'center'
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
  fontFamily: 'Proxima, sans-serif'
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

const chooseFileBtn = {
  display: 'inline-block',
  padding: '10px 20px',
  backgroundColor: '#981D16',
  color: '#fff',
  textAlign: 'center',
  borderRadius: '6px',
  cursor: 'pointer',
  userSelect: 'none',
  fontSize: '1rem',
  fontFamily: 'Funnel, sans-serif',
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
  marginBottom  : '6px',
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  marginTop: '10px',
  fontFamily: 'Funnel, sans-serif',
  minWidth: '600px',
  fontSize:  '0.85rem'
};

const tableHeader = {
  borderBottom: '2px solid #981D16',
  padding: '10px',
  textAlign: 'left',
  fontFamily: 'Funnel, sans-serif',
  color: '#051522',
  whiteSpace: 'nowrap'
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


const modalContentStyle = {
  backgroundColor: '#fff',
  borderRadius: '12px',
  width: '100%',
  maxWidth: '1000px',
  minWidth: '300px',
  boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
  padding: '30px',
  boxSizing: 'border-box', // Ensures padding doesn't affect width
  maxHeight: '90vh',
  overflowY: 'auto',
  fontFamily: 'Proxima, sans-serif',
};


const imagePreviewStyle = {
  width: '120px',
  height: 'auto',
  borderRadius: '6px',
  boxShadow: '1px 1px 5px rgba(0,0,0,0.1)',
  objectFit: 'cover',
  marginTop: '10px',
  display: 'block'
};

const removeImageBtn = {
  position: 'absolute',
  top: '5px',
  right: '-8px',
  backgroundColor: '#981D16',
  border: 'none',
  borderRadius: '50%',
  color: '#fff',
  width: '22px',
  height: '22px',
  cursor: 'pointer',
  fontWeight: 'bold',
  fontSize: '16px',
  lineHeight: '18px',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  opacity: 0.85,
  transition: 'opacity 0.2s ease-in-out'
};

const previewImagesContainer = {
  flex: 1,
  minWidth: '100px',        // ↓ reduced from 180px
  maxWidth: '400px',   
  maxHeight: 'auto',
  overflowY: 'auto',
  border: '1px solid #ddd',
  borderRadius: '6px',
  paddingLeft: '10px',
  paddingRight: '10px',
  backgroundColor: '#faf6e9',
  fontFamily: 'Proxima, sans-serif'
};

const zoomOverlayStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100vw',
  height: '100vh',
  backgroundColor: 'rgba(0,0,0,0.85)',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  zIndex: 3000,
  cursor: 'zoom-out',
  padding: '15px'
};

const zoomImageStyle = {
  maxWidth: '95%',
  maxHeight: '95%',
  borderRadius: '12px',
  boxShadow: '0 5px 15px rgba(0,0,0,0.5)',
  objectFit: 'contain',
  userSelect: 'none',
};

const zoomCloseBtn = {
  position: 'fixed',
  top: '15px',
  right: '20px',
  fontSize: '2rem',
  color: '#fff',
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  fontWeight: 'bold',
  userSelect: 'none',
  zIndex: 3100,
  lineHeight: 1,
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
export default Books;
