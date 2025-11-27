import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { VideoAnalysis } from '../types';
import { Sparkles, List, FileText } from 'lucide-react';

interface AnalysisResultProps {
  data: VideoAnalysis;
}

const AnalysisResult: React.FC<AnalysisResultProps> = ({ data }) => {
  return (
    <div className="grid grid-cols-1 gap-6 text-gray-200">
      
      {/* Summary Section */}
      <div className="bg-[#1f1f1f] rounded-xl p-6 border border-gray-800 shadow-sm">
        <div className="flex items-center gap-2 mb-4 text-red-500">
          <Sparkles size={20} />
          <h2 className="text-lg font-semibold uppercase tracking-wider">Resumo</h2>
        </div>
        <div className="prose prose-invert prose-p:text-gray-300 max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {data.summary}
          </ReactMarkdown>
        </div>
      </div>

      {/* Details Section */}
      <div className="bg-[#1f1f1f] rounded-xl p-6 border border-gray-800 shadow-sm">
         <div className="flex items-center gap-2 mb-4 text-blue-400">
          <List size={20} />
          <h2 className="text-lg font-semibold uppercase tracking-wider">Detalhes Chave</h2>
        </div>
        <div className="prose prose-invert prose-li:text-gray-300 max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {data.details}
          </ReactMarkdown>
        </div>
      </div>

    </div>
  );
};

export default AnalysisResult;
