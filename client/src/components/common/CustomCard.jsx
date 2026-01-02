import React from "react";
import { Card, Col, Row } from "react-bootstrap";
import styles from './CustomCard.module.css'

const CustomCard = ({title,value,className}) => {
  return (
    <Card className={`${styles['customCard']} mt-2 mt-lg-5`}>
      <Row className="text-start">
        <Col>
         <h1 className={`${styles['titleStyle']} ${className}`}>{title}</h1>
          <h2 className={`fs-4 ${className}`}>₹{value}</h2>
          <p className={`${styles['paraStyle']} ${className}`}>All time</p>
        </Col>
      </Row>
    </Card>
  );
};

export default CustomCard;
