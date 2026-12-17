import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Row, Col, Container, Button } from "react-bootstrap";
import { BsArrowUpRightCircleFill } from "react-icons/bs";
import Registration from "./Registration";
import LoginForm from "./Login";
import "./HomePage.css";
import {
  FaCheckCircle,
  FaCalendarCheck,
  FaBullseye,
  FaRegSmileBeam,
} from "react-icons/fa";
import sepndora2 from "../../assets/spendora2.png";
import HomePageCard from "./HomePageCard";

const HomePage = () => {
  const [activeModal, setActiveModal] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === "/login") {
      setActiveModal("login");
    } else if (location.pathname === "/register") {
      setActiveModal("register");
    } else {
      setActiveModal(null);
    }
  }, [location]);

  const openRegister = () => {
    setActiveModal("register");
    navigate("/register");
  };

  const openLogin = () => {
    setActiveModal("login");
    navigate("/login");
  };

  const closeModal = () => {
    setActiveModal(null);
    navigate("/");
  };

  const switchToLogin = () => {
    setActiveModal("login");
    navigate("/login");
  };

  const switchToRegister = () => {
    setActiveModal("register");
    navigate("/register");
  };

  const handleLoginSuccess = (username) => {
    closeModal();
    navigate("/dashboard", { replace: true });
  };

  const handleRegistrationSuccess = () => {
    switchToLogin();
  };

  const handleStartJourney = () => {
    openRegister();
  };

  const cardData = [
    {
      icon: FaCheckCircle,
      title: "Easy to Use",
      description:
        "Our user-friendly interface helps you track your expenses quickly and efficiently, without any complexity.",
    },
    {
      icon: FaCalendarCheck,
      title: "Daily Tracking",
      description:
        "Log your everyday transactions effortlessly and keep an eye on your spending patterns in real time.",
    },
    {
      icon: FaBullseye,
      title: "Goal Achieving",
      description:
        "Set financial goals and monitor your progress with insights that keep you motivated to save and succeed.",
    },
    {
      icon: FaRegSmileBeam,
      title: "Free to Use",
      description:
        "Enjoy all features without spending a penny. Spendora is completely free to help you manage your finances stress-free.",
    },
  ];

  return (
    <Container className="my-5">
      <Row className="d-flex">
        <Col xs={12} md={{ span: 10, offset: 1 }}>
          <Row className="align-items-center">
            <Col xs={12} md={6}>
              <h1 className="heading">Transform the way you manage money.</h1>
              <p className="para">
                Track personal expenses, manage your budget <span className="desktopbreak"><br /></span>and achieve
                your financial goals with ease!
              </p>
              <p className="para2">
                With Spendora, managing money becomes simple and stress-free.
                Understand where your money goes, set smart goals, and watch
                your savings grow every month.
              </p>
              <Button className="but mt-3 fs-4 mb-4" onClick={handleStartJourney}>
                Start Your Journey
                <BsArrowUpRightCircleFill className="ms-3" />
              </Button>
            </Col>

            <Col xs={12} md={6}>
              <img
                src={sepndora2}
                alt="Expense Tracker"
                className="img-fluid"
              />
            </Col>
          </Row>
        </Col>
      </Row>

      <Row className="justify-content-center">
        <h2 className="text-white mt-5 mb-4 text-center">Why Spendora?</h2>
        <Col xs={12} md={10}>
          <Row>
            {cardData.map((item, index) => (
              <Col
                key={index}
                xs={12}
                sm={6}
                md={4}
                className="d-flex justify-content-center mb-4"
              >
                <HomePageCard
                  icon={item.icon}
                  title={item.title}
                  description={item.description}
                />
              </Col>
            ))}
          </Row>
        </Col>
      </Row>

      <Registration
        show={activeModal === "register"}
        handleClose={closeModal}
        switchToLogin={switchToLogin}
        onRegistrationSuccess={handleRegistrationSuccess}
        onLoginSuccess={handleLoginSuccess}
      />

      <LoginForm
        show={activeModal === "login"}
        handleClose={closeModal}
        switchToRegister={switchToRegister}
        onLoginSuccess={handleLoginSuccess}
      />
    </Container>
  );
};

export default HomePage;
