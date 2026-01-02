import React from "react";
import { Button } from "react-bootstrap";

const CustomButton = ({ text, onClick, className }) => {
  return (
    <button className={className} onClick={onClick} type="button" >
      {text}
    </button>
  );
};

export default CustomButton;
