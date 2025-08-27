import React from 'react';
import { NavLink } from 'react-router-dom';
import './Navbar.css';

function Navbar() {
  return (
    <nav className="navbar">
      <img src="/Logo_unillanos.png" alt="Logo" className="logo" />
      <NavLink to="/" className={({ isActive }) => isActive ? 'tab active-tab' : 'tab'}>INICIO</NavLink>
      <NavLink to="/tablas" className={({ isActive }) => isActive ? 'tab active-tab' : 'tab'}>TABLAS</NavLink>
      <NavLink to="/graficos" className={({ isActive }) => isActive ? 'tab active-tab' : 'tab'}>GRÁFICOS</NavLink>
      <NavLink to="/controles" className={({ isActive }) => isActive ? 'tab active-tab' : "tab"}>CONTROLES</NavLink>
    </nav>
  );
}

export default Navbar;

