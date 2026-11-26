import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScannerView } from '@/components/ScannerView';
import type { RecognitionResult } from '@/types';

export function RecognizePage() {
  const navigate = useNavigate();
  const [currentResult, setCurrentResult] = useState<RecognitionResult | null>(null);

  return (
    <div className="p-6 sm:p-8 lg:p-12 max-w-7xl mx-auto space-y-10 animate-fade-in">
      <ScannerView
        currentResult={currentResult}
        onRecognitionComplete={(result) => setCurrentResult(result)}
        onOpenPipeline={(result) => {
          sessionStorage.setItem('current_recognition', JSON.stringify(result));
          navigate('/pipeline-visualizer');
        }}
      />
    </div>
  );
}

export default RecognizePage;
