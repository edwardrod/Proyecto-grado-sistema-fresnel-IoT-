import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { parseISO, isAfter, isBefore } from 'date-fns';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Inicio from './pages/Inicio';
import Tablas from './pages/Tablas';
import Graficos from './pages/Graficos';
import Controles from './pages/Controles'; // importar el componente

function App() {
return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/controles" element={<Controles />} />
        <Route path="/tablas" element={<Tablas />} />
        <Route path="/graficos" element={<Graficos />} />

      </Routes>
    </Router>
  );


  return (
    <div style={{ padding: '2rem', backgroundColor: '#e5e5e5', minHeight: '100vh' }}>
      <div
        style={{
          backgroundColor: '#ffffff',
          color: 'black',
          display: 'flex',
          alignItems: 'center',
          padding: '1rem',
          borderBottom: '5px solid #ffffff',
        }}
      >
        <img
          src="/Logo_unillanos.png"
          alt="Logo Unillanos"
          style={{ height: '60px', marginRight: '1rem' }}
        />
        <h2 style={{ margin: 0 }}>Universidad de los Llanos - Sistema Fresnel</h2>
      </div>
    </div>
  );

}

export default App;
