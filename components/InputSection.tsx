import React, { useState } from 'react';
import { Search, FileText, ChevronDown, ChevronUp } from 'lucide-react';

interface InputSectionProps {
  onAnalyze: (url: string, transcript?: string) => void;
  isLoading: boolean;
}

const InputSection: React.FC<InputSectionProps> = ({ onAnalyze, isLoading }) => {
  const [url, setUrl] = useState('');
  const [showTranscriptInput, setShowTranscriptInput] = useState(false);
  const [transcript, setTranscript] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim() || transcript.trim()) {
      onAnalyze(url.trim(), transcript.trim());
    }
  };

  const hasContent = url.trim().length > 0 || transcript.trim().length > 0;

  return (
    <div className="w-full max-w-3xl mx-auto mb-8">
      <form onSubmit={handleSubmit} className="relative z-10">
        <div className="relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-red-600 to-red-400 rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative flex items-center bg-[#1f1f1f] rounded-lg border border-gray-700 shadow-xl">
            <div className="pl-4 text-gray-400">
              <Search size={20} />
            </div>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Cole o link do YouTube aqui..."
              className="w-full bg-transparent border-none text-white px-4 py-4 focus:outline-none focus:ring-0 placeholder-gray-500"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !hasContent}
              className={`mr-2 px-6 py-2 rounded-md font-medium transition-all ${
                isLoading || !hasContent
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-red-600 text-white hover:bg-red-700 shadow-lg hover:shadow-red-500/20'
              }`}
            >
              {isLoading ? 'Analisando...' : 'Analisar'}
            </button>
          </div>
        </div>

        {/* Optional Transcript Toggle */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowTranscriptInput(!showTranscriptInput)}
            className="flex items-center text-xs text-gray-400 hover:text-white transition-colors"
          >
            {showTranscriptInput ? <ChevronUp size={14} className="mr-1" /> : <ChevronDown size={14} className="mr-1" />}
            <FileText size={14} className="mr-1" />
            {showTranscriptInput ? "Ocultar área de texto" : "Adicionar transcrição ou texto para resumir (sem vídeo)"}
          </button>
          
          {showTranscriptInput && (
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Cole a transcrição do vídeo ou qualquer texto que deseja resumir aqui..."
              className="w-full mt-2 bg-[#1f1f1f] border border-gray-700 rounded-lg p-3 text-sm text-gray-300 focus:outline-none focus:border-red-500 h-48"
            />
          )}
        </div>
      </form>
    </div>
  );
};

export default InputSection;