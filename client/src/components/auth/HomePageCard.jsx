import React from "react";
import styles from "./HomePageCard.module.css";

const HomePageCard = ({ icon: Icon, title, description }) => {
  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.icon}>
          <Icon size={22} />
        </div>
        <h4 className={styles.title}>{title}</h4>
      </div>
      <p className={styles.description}>{description}</p>
    </div>
  );
};

export default HomePageCard;
