import React, { useState, useEffect } from 'react';
import { FaBars, FaTimes } from 'react-icons/fa';
import myImage from "../media/logo-nobg.png"; 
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

const Welcome = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const width = useWindowWidth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const handleClick = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
      setMenuOpen(false); 
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleResize = () => {
    setIsMobile(window.innerWidth <= 768);
  };

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 100);
    };

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const navItems = [
    { label: "Home", id: "home", type: "scroll" },
    { label: "About", id: "about", type: "scroll" },
    { label: "Contact", id: "contact", type: "scroll" },
  ];

  return (
    <div>
      {/* Fixed Background */}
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

      {/* Navigation */}
      <div
  style={{
    position: "absolute",
    top: "5%",
    width: "100%",
    display: "flex",
    justifyContent: "center",
    zIndex: 3,
    flexDirection: isMobile ? "column" : "row",
    alignItems: "center",
  }}
>
  {/* Burger Icon for Mobile */}
  {isMobile ? (
    <div style={{ position: "absolute", top: "10px", left: "10px" }}>
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        style={{
          background: "transparent",
          border: "none",
          fontSize: "2rem",
          cursor: "pointer",
          color: "#1C1E1Fff",
        }}
        aria-label="Toggle navigation menu"
      >
        {menuOpen ? <FaTimes /> : <FaBars />}
      </button>
    </div>
  ) : (
    <>
      {navItems.map((item) =>
        item.type === "scroll" ? (
          <span
            key={item.id}
            style={{
              fontSize: "1.3rem",
              color: "#1C1E1Fff",
              cursor: "pointer",
              fontFamily: "Proxima",
              fontWeight: "bold",
              margin: "0 30px",
            }}
            onClick={() => handleClick(item.id)}
          >
            {item.label}
          </span>
        ) : (
          <a
            key={item.label}
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: "1.3rem",
              color: "#1C1E1Fff",
              cursor: "pointer",
              fontFamily: "Proxima",
              fontWeight: "bold",
              margin: "0 30px",
              textDecoration: "none",
            }}
          >
            {item.label}
          </a>
        )
      )}

      {/* Desktop Login Button */}
      <a
        href="/login"
        style={{
          fontSize: "1.3rem",
          color: "#FFF",
          backgroundColor: "#981D16",
          padding: "10px 20px",
          borderRadius: "8px",
          border: "none",
          cursor: "pointer",
          fontFamily: "Proxima",
          fontWeight: "bold",
          margin: "0 30px",
          textDecoration: "none",
        }}
      >
        Login
      </a>
    </>
  )}

  {/* Mobile Dropdown Menu */}
  {menuOpen && (
    <div
      style={{
        position: "absolute",
        top: "60px",
        left: "20px",
        backgroundColor: "#FAF6E9",
        padding: "15px 20px",
        borderRadius: "12px",
        boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
        transition: "opacity 0.3s ease-in-out",
        animation: "fadeIn 0.3s ease-in-out",
        zIndex: 10,
        minWidth: "200px",
        minHeight: "100px",
      }}
    >
      {navItems.map((item) => (
        <div
          key={item.id}
          style={{
            fontSize: "1rem",
            color: "#051522ff",
            padding: "10px",
            cursor: "pointer",
            borderRadius: "8px",
            transition: "all 1s ease",
            fontFamily: "Proxima",
          }}
          onClick={() => handleClick(item.id)}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#f8dd71")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "transparent")
          }
        >
          {item.label}
        </div>
      ))}

      {/* Mobile Login Link */}
      <a
        href="/login"
        style={{
          display: "block",
          fontSize: "1rem",
          color: "#FFF",
          backgroundColor: "#981D16", // <-- Add this line
          padding: "10px",
          borderRadius: "8px",
          fontFamily: "Proxima",
          textDecoration: "none",
          transition: "background-color 0.3s ease",
        }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.backgroundColor = "#f8dd71")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.backgroundColor = "transparent")
        }
      >
        Login
      </a>
    </div>
  )}
</div>


      {/* Home Section */}
      <div id="home" style={{
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: isMobile ? "20px" : "0"
      }}>
        <div style={{
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          width: "100%",
          justifyContent: "center",
          alignItems: "center",
          gap: "20px",
        }}>
          <div style={{ width: isMobile ? "100%" : "50%", display: "flex", justifyContent: "center" }}>
            <img src={myImage} alt="Welcome" style={{
              width: isMobile ? "80%" : "80%",
              height: "auto",
              margin: "auto",
            }} />
          </div>
          <div style={{
            width: isMobile ? "100%" : "50%",
            display: "flex",
            flexDirection: "column",
            alignItems: isMobile ? "center" : "flex-start",
            textAlign: isMobile ? "center" : "left"
          }}>
            <h1 style={{
              fontSize: isMobile ? "3rem" : "5.5rem",
              margin: "0",
              color: "#051522ff",
              fontWeight: "bold",
              fontFamily: "Funnel",
            }}>Soon to Operate</h1>
            <hr style={{ width: "80%", margin: "10px 0" }} />
            <p style={{
              fontSize: isMobile ? "1.5rem" : "2.5rem",
              color: "#981D16ff",
              width: isMobile ? "90%" : "50%",
              fontFamily: "Funnel",
            }}>Just a Few Click Away... Your Online Gateway to Great Reads!</p>
          </div>
        </div>
      </div>

      {/* About Section */}
      <div id="about" style={{
        width: isMobile ? "90%" : "70%",
        height: "auto",
        margin: "auto",
        padding: "50px 20px",
        textAlign: "center",
        color: "#051522ff",
      }}>
        <h2 style={{ fontSize: "3rem", fontFamily: "Proxima", marginBottom: "7%" }}>About Us</h2>
        <div style={{
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "20px",
        }}>
          <div style={{
            flex: "1",
            paddingRight: isMobile ? "0" : "20px",
            textAlign: isMobile ? "center" : "left"
          }}>
            <p style={{
              fontSize: isMobile ? "2rem" : "3rem",
              color: "#051522ff",
              fontWeight: "800",
              fontFamily: "Proxima",
            }}>Paginas Prime Publishing Corporation</p>
            <p style={{
              fontSize: "1.2rem",
              color: "#051522ff",
              fontFamily: "Funnel",
            }}>
              Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum.
            </p>
            <hr style={{ width: "90%", margin: "10px auto" }} />
          </div>
          <div style={{
            flex: "1",
            display: "flex",
            justifyContent: "center",
            alignItems: "center"
          }}>
            <img src={myImage} alt="About Me" style={{
              width: "100%",
              height: "auto",
              objectFit: "contain",
              borderRadius: "10px",
            }} />
          </div>
        </div>
      </div>

      {/* Contact Section */}
      <div id="contact" style={{
        padding: "50px 20px",
        textAlign: "center",
        color: "#1C1E1Fff",
        fontFamily: "Funnel",
      }}>
        <h2 style={{ fontSize: "3rem", fontFamily: "Proxima" }}>Contact Us</h2>
        <hr style={{ width: "100%", margin: "10px 0" }} />
        <div style={{ fontSize: "1.2rem", margin: "20px 0" }}>
          <p>Email: <a href="mailto:paginasprimepub@gmail.com" style={{ color: "#F69E20ff" }}>paginasprimepub@gmail.com</a></p>
          <p>Phone: <a href="tel:+639552371020" style={{ color: "#F69E20ff" }}>+639552371020</a></p>
          <p>Address: Brgy. Paligsahan 35B Panay Ave. 1103, Quezon City, Metro Manila, Philippines</p>
        </div>
      
      </div>

       {/* Scroll To Top */}
       {showScrollTop && (
        <button onClick={scrollToTop} style={{
          position: "fixed",
          width: "50px",
          height: "50px",
          bottom: "20px",
          right: "20px",
          backgroundColor: "#f8dd71",
          border: "none",
          borderRadius: "30%",
          padding: "0px",
          fontSize: "2rem",
          color: "#101414",
          cursor: "pointer",
          boxShadow: "0 4px 8px rgba(0, 0, 0, 0.2)",
        }}>↑</button>
      )}

       {/* Footer */}
       <footer style={{
        width: "100%",
        padding: "20px 0",
        backgroundColor: "#051522ff",
        color: "#EEEEEE",
        textAlign: "center",
        fontFamily: "Proxima",
        fontSize: "1rem",
      }}>
        <p style={{ margin: "5px 0" }}>© 2025 Paginas Prime Publishing Corporation. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Welcome;
