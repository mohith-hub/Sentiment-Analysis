import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* Temporarily set to "never" for intro debugging; restore "user" after testing */}
    <MotionConfig reducedMotion="never">
      <App />
    </MotionConfig>
  </StrictMode>
);
