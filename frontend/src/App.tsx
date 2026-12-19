import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@/lib/theme';
import { AppRoutes } from '@/routes/AppRoutes';

export function App() {
  return (
    <ThemeProvider>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </MotionConfig>
      </LazyMotion>
    </ThemeProvider>
  );
}

export default App;
