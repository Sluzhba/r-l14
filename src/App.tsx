
import React from 'react';
import './App.css';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import MoneySections from './components/MoneySections';

const App: React.FC = () => {
  return (
    <div className="App">
      <MoneySections />
      <ToastContainer position="top-right" />
    </div>
  );
};

export default App;
