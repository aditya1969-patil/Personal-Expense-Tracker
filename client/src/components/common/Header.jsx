import { Container, Nav, Navbar, Button } from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import "../auth/HomePage.css";

import Registration from "../auth/Registration";
import LoginForm from "../auth/Login";

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }
    setIsAuthenticated(!!token);
    setUsername(storedUser?.name || storedUser?.email || "");
  }, [location]);
  useEffect(() => {
  const handleScroll = () => {
    if (window.innerWidth < 992) {   
      setExpanded(false);
    }
  };

  window.addEventListener("scroll", handleScroll);
  return () => window.removeEventListener("scroll", handleScroll);
}, []);


  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("rememberedEmail");
    setIsAuthenticated(false);
    setUsername("");
    navigate("/");
  };

  const handleLoginSuccess = (user) => {
    setIsAuthenticated(true);
    setUsername(user?.name || user?.email || "");
    setShowLogin(false);
    navigate("/dashboard");
  };

  const switchToRegister = () => {
    setShowLogin(false);
    setTimeout(() => setShowRegister(true), 300);
  };

  const switchToLogin = () => {
    setShowRegister(false);
    setTimeout(() => setShowLogin(true), 300);
  };

  return (
    <>
      <Navbar
        bg="dark"
        variant="dark"
        expand="lg"
        className="sticky-top"
        expanded={expanded} 
      >
        <Container>
          <Navbar.Brand
            as={Link}
            to="/"
            className="fw-bold"
            onClick={() => setExpanded(false)}
          >
            Spendora
          </Navbar.Brand>

          <Navbar.Toggle
            aria-controls="basic-navbar-nav"
            onClick={() => setExpanded((prev) => !prev)} 
          />

          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="me-auto">
              {isAuthenticated && (
                <>
                  <Nav.Link
                    as={Link}
                    to="/dashboard"
                    className="fw-semibold"
                    onClick={() => setExpanded(false)}
                  >
                    Dashboard
                  </Nav.Link>

                  <Nav.Link
                    as={Link}
                    to="/transactionhistory"
                    className="fw-semibold"
                    onClick={() => setExpanded(false)}
                  >
                    Transaction History
                  </Nav.Link>

                  <Nav.Link
                    as={Link}
                    to="/goal"
                    className="fw-semibold"
                    onClick={() => setExpanded(false)}
                  >
                    Goals
                  </Nav.Link>
                </>
              )}
            </Nav>

            <Nav className="ms-auto">
              {isAuthenticated ? (
                <>
                {username && (
                  <span className="text-light me-2 align-self-center">{username}</span>
                )}
                <Button
                  variant="outline-light"
                  size="sm"
                  onClick={() => {
                    handleLogout();
                    setExpanded(false);
                  }}
                >
                  Logout
                </Button>
                </>
              ) : (
                <Button
                  variant="outline-light"
                  size="sm"
                  className="me-2 headingbtn"
                  onClick={() => {
                    setShowLogin(true);
                    setExpanded(false);
                  }}
                >
                  Get Started
                </Button>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <LoginForm
        show={showLogin}
        handleClose={() => setShowLogin(false)}
        switchToRegister={switchToRegister}
        onLoginSuccess={handleLoginSuccess}
      />

      <Registration
        show={showRegister}
        handleClose={() => setShowRegister(false)}
        switchToLogin={switchToLogin}
      />
    </>
  );
};

export default Header;
