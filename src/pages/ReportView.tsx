import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Camera, UploadCloud, Loader2, CheckCircle, Sparkles, RefreshCw, AlertTriangle, Send } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { useAppStore } from '../store';
import { createIssue, updateIssue } from '../lib/api';
import { toast } from 'sonner';

export default function ReportView() {
  const navigate = useNavigate();
  const { currentLocation, user } = useAppStore();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [loaderMessageIndex, setLoaderMessageIndex] = useState(0);

  const loaderMessages = [
    "Uploading high-resolution image...",
    "Initializing Gemini vision neural core...",
    "Analyzing visual layout and composition...",
    "Detecting civic hazard indicators...",
    "Calculating geolocational coordinates...",
    "Estimating priority and damage severity...",
    "Coordinating municipal dispatch routing...",
    "Structuring report metadata payload..."
  ];

  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      setLoaderMessageIndex(0);
      interval = setInterval(() => {
        setLoaderMessageIndex((prev) => (prev + 1) % loaderMessages.length);
      }, 1600);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // ... keep compressImage function same
  const compressImage = (imageFile: File, maxWidth = 1024, maxHeight = 1024, quality = 0.7): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(imageFile);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas 2D context not available'));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Canvas toBlob returned null'));
                return;
              }
              const compressedFile = new File([blob], imageFile.name.replace(/\.[^/.]+$/, "") + ".jpg", {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const onDrop = (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      handleFileSelection(acceptedFiles[0]);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    maxFiles: 1
  } as any);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelection = async (selectedFile: File) => {
    try {
      const compressed = await compressImage(selectedFile);
      setFile(compressed);
      setPreview(URL.createObjectURL(compressed));
      analyzeImage(compressed);
    } catch (error) {
      console.error('Image compression failed, using original file:', error);
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      analyzeImage(selectedFile);
    }
  };

  const analyzeImage = async (imageFile: File) => {
    setIsAnalyzing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(imageFile);
      reader.onloadend = async () => {
        try {
          const base64data = reader.result;
          
          const uploadRes = await fetch('/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              file: base64data,
              fileName: `issue-${Date.now()}.jpg`
            })
          });
          
          if (!uploadRes.ok) throw new Error('Image upload failed');
          const uploadData = await uploadRes.json();
          const imageUrl = uploadData.url;

          const response = await fetch('/api/analyze-issue', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageUrl: imageUrl,
              location: currentLocation || { lat: 0, lng: 0 }
            })
          });

          if (!response.ok) throw new Error('Analysis failed');

          const result = await response.json();
          setAnalysisResult({ ...result, imageUrl: imageUrl });
          setIsAnalyzing(false);
        } catch (error) {
          console.error(error);
          toast.error('Failed to analyze image. Please try again.');
          setIsAnalyzing(false);
        }
      };
    } catch (error) {
      console.error(error);
      toast.error('Failed to analyze image. Please try again.');
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = async () => {
    if (!analysisResult || !user) return;
    setIsSubmitting(true);
    
    try {
      const issueId = await createIssue({
        title: analysisResult.title,
        description: analysisResult.description,
        category: analysisResult.category,
        location: currentLocation || { lat: 37.7749, lng: -122.4194 },
        imageUrl: analysisResult.imageUrl,
        severity: analysisResult.severity,
        status: 'Reported',
        impactScore: Math.floor(Math.random() * 50) + 20, // Will be overridden by Agent
        authorId: user.id,
        authorName: user.displayName,
        createdAt: Date.now(),
        likes: 0,
        verificationCount: 0,
        confidenceScore: analysisResult.confidenceScore,
        suggestedDepartment: analysisResult.suggestedDepartment,
        estimatedImpact: analysisResult.estimatedImpact,
        estimatedPriority: analysisResult.estimatedPriority,
        estimatedCost: analysisResult.estimatedCost,
        estimatedRepairTime: analysisResult.estimatedRepairTime
      });

      // Trigger LangGraph Orchestration Layer asynchronously
      fetch('/api/orchestrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issueId,
          description: analysisResult.description,
          imageUrl: analysisResult.imageUrl,
          lat: currentLocation?.lat || 37.7749,
          lng: currentLocation?.lng || -122.4194,
          reporterId: user.id
        })
      })
      .then(res => res.json())
      .then(finalState => {
        if (finalState && finalState.auditTrail) {
          const updateData: any = {
             auditTrail: finalState.auditTrail,
             status: finalState.status || 'Active'
          };
          if (finalState.category !== undefined) updateData.category = finalState.category;
          if (finalState.severity !== undefined) updateData.severity = finalState.severity;
          if (finalState.safetyRisk !== undefined) updateData.safetyRisk = finalState.safetyRisk;
          if (finalState.impactScore !== undefined) updateData.impactScore = finalState.impactScore;
          if (finalState.priority !== undefined) updateData.priority = finalState.priority;
          if (finalState.assignedDepartment || finalState.suggestedDepartment) updateData.suggestedDepartment = finalState.assignedDepartment || finalState.suggestedDepartment;
          if (finalState.estimatedRepairCost || finalState.estimatedCost) updateData.estimatedCost = finalState.estimatedRepairCost || finalState.estimatedCost;
          if (finalState.slaDeadline !== undefined) updateData.slaDeadline = finalState.slaDeadline;

          updateIssue(issueId, updateData)
            .catch(e => console.error("Failed to update issue with orchestration results", e));
        }
      })
      .catch(err => console.error("LangGraph Orchestration failed to start", err));

      toast.success('Issue reported successfully!');
      navigate(`/issue/${issueId}`);
    } catch (error) {
      console.error(error);
      toast.error('Failed to report issue.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#0A0A0B] p-5 pb-6 text-white">
      {/* Dynamic Keyframes and Custom Classes */}
      <style>{`
        @keyframes scan-line {
          0% { top: 4%; }
          50% { top: 96%; }
          100% { top: 4%; }
        }
        @keyframes spinning-google {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse-ring {
          0% { transform: scale(0.95); opacity: 0.3; }
          50% { transform: scale(1.1); opacity: 0.7; }
          100% { transform: scale(0.95); opacity: 0.3; }
        }
        @keyframes fade-slide-up {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes border-glow-spin {
          0% { transform: translate(-50%, -50%) rotate(0deg); }
          100% { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes shimmer {
          0% { left: -150%; }
          50% { left: 150%; }
          100% { left: 150%; }
        }
        .animate-shimmer-effect {
          position: absolute;
          top: 0;
          height: 100%;
          width: 50%;
          background: linear-gradient(to right, transparent, rgba(255,255,255,0.15), transparent);
          transform: skewX(-15deg);
          animation: shimmer 2s infinite;
        }
      `}</style>

      {/* Top Header */}
      <div className="sticky top-0 z-20 bg-[#0A0A0B]/80 backdrop-blur-md py-4 border-b border-white/5 flex items-center justify-center mb-6">
        <h1 className="text-lg font-bold tracking-tight text-white">Report Incident</h1>
      </div>

      {!file && (
        <div className="flex-1 flex flex-col items-center justify-center space-y-10 py-6" style={{ animation: 'fade-slide-up 0.4s ease-out forwards' }}>
          <div className="w-full text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#4285F4]/10 border border-[#4285F4]/20 flex items-center justify-center text-[#4285F4] mb-2 shadow-inner">
              <Camera size={28} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Capture Evidence</h2>
              <p className="text-sm text-zinc-400 mt-1 max-w-[280px] mx-auto leading-relaxed">
                Snap a photo of the road hazard, graffiti, broken utility, or trash pile.
              </p>
            </div>
            
            {/* Shutter button with glowing animation */}
            <div className="flex items-center justify-center pt-6">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="group relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 active:scale-95 hover:shadow-[0_0_30px_rgba(66,133,244,0.25)] focus:outline-none"
              >
                {/* Spinning Google Colored Ring */}
                <span className="absolute inset-0 rounded-full p-[2px] bg-gradient-to-r from-[#4285F4] via-[#EA4335] to-[#FBBC05] opacity-80 group-hover:opacity-100 transition-opacity duration-300 animate-spin" style={{ animationDuration: '6s' }} />
                {/* Background inner dark circle */}
                <span className="absolute inset-[3px] rounded-full bg-[#0A0A0B]" />
                {/* Central trigger button */}
                <span className="absolute inset-[8px] rounded-full bg-zinc-900 border border-zinc-800 group-hover:bg-white group-hover:scale-95 transition-all duration-300 flex items-center justify-center shadow-lg">
                  <Camera size={24} className="text-[#4285F4] group-hover:text-zinc-950 group-hover:rotate-6 transition-all duration-300" />
                </span>
              </button>
            </div>
          </div>
          
          <input 
            type="file" 
            accept="image/*" 
            capture="environment"
            className="hidden" 
            ref={fileInputRef}
            onChange={(e) => e.target.files && handleFileSelection(e.target.files[0])}
          />

          {/* Upload card option */}
          <div 
            {...getRootProps()} 
            className="w-full max-w-sm p-6 border border-zinc-800/80 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all hover:bg-zinc-900/30 hover:border-zinc-700/80 bg-zinc-950/40 relative overflow-hidden group shadow-md"
          >
            <input {...getInputProps()} />
            {/* Soft background radial glow */}
            <div className="absolute -inset-10 bg-[#4285F4]/5 rounded-full filter blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            
            <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center justify-center text-zinc-400 group-hover:text-white group-hover:border-zinc-700 transition-all duration-300 mb-3 relative z-10">
              <UploadCloud size={22} />
            </div>
            <p className="text-zinc-200 font-semibold text-sm relative z-10">Upload from camera roll</p>
            <p className="text-zinc-500 text-xs mt-1 relative z-10">Drag and drop or browse files</p>
          </div>
        </div>
      )}

      {/* Modern Loader screen with Google Gradient Border revolving around image */}
      {file && isAnalyzing && (
        <div className="flex-1 flex flex-col items-center justify-center py-6" style={{ animation: 'fade-slide-up 0.4s ease-out forwards' }}>
          
          {/* Revolving border around the preview container */}
          <div className="relative w-full max-w-sm aspect-[3/4] rounded-2xl p-[3px] overflow-hidden mb-8 bg-zinc-950 shadow-[0_10px_40px_rgba(0,0,0,0.6)]">
            
            {/* Conic Google Gradient rotating infinitely */}
            <div 
              className="absolute left-1/2 top-1/2 w-[220%] h-[220%] origin-center"
              style={{
                background: 'conic-gradient(from 0deg, #4285F4 0%, #EA4335 25%, #FBBC05 50%, #34A853 75%, #4285F4 100%)',
                animation: 'border-glow-spin 4s linear infinite',
              }}
            />
            
            {/* Image content inside the rotating border border */}
            <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-black flex items-center justify-center">
              <img 
                src={preview!} 
                alt="Uploading..." 
                className="w-full h-full object-cover opacity-50 scale-105 filter blur-[1px]" 
              />
              
              {/* Scan laser line moving up and down */}
              <div 
                className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#4285F4] to-transparent shadow-[0_0_15px_#4285F4]"
                style={{
                  animation: 'scan-line 3s ease-in-out infinite'
                }}
              />
              
              {/* Inner ambient shadow gradients */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/85" />
              
              {/* Inner loading graphics */}
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 space-y-6">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-2 border-dashed border-white/20 animate-spin" style={{ animationDuration: '15s' }} />
                  <div className="absolute inset-2 rounded-full border border-dashed border-white/10 animate-spin" style={{ animationDuration: '8s', animationDirection: 'reverse' }} />
                  
                  {/* Glowing halo ring */}
                  <div className="absolute -inset-1 rounded-full border border-[#4285F4]/30 animate-pulse" style={{ animation: 'pulse-ring 2s infinite' }} />
                  
                  {/* Premium core */}
                  <div className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
                    <Sparkles size={24} className="text-[#4285F4] animate-pulse" />
                  </div>
                </div>

                <div className="text-center space-y-2 px-4 max-w-[280px]">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 size={16} className="text-[#4285F4] animate-spin" />
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#4285F4]">AI System Scanning</span>
                  </div>
                  <div className="min-h-[56px] flex items-center justify-center">
                    <h3 
                      key={loaderMessageIndex}
                      className="text-base font-bold text-white tracking-tight leading-snug"
                      style={{
                        animation: 'fade-slide-up 0.3s ease-out forwards'
                      }}
                    >
                      {loaderMessages[loaderMessageIndex]}
                    </h3>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cycling diagnostic animations */}
          <div className="w-full max-w-sm text-center space-y-3 px-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-semibold text-[#FBBC05] uppercase tracking-wider">
              <RefreshCw size={10} className="animate-spin" style={{ animationDuration: '3s' }} />
              <span>Real-time Diagnostics</span>
            </div>
            
            <p className="text-xs text-zinc-500 max-w-[280px] mx-auto leading-normal">
              Analyzing photo evidence to extract category, severity, and department routes instantly.
            </p>
          </div>
        </div>
      )}

      {/* Analysis Done screen with polished modern details and Google colored submission CTA */}
      {file && !isAnalyzing && analysisResult && (
        <div className="flex-1 overflow-y-auto pb-4 space-y-6" style={{ animation: 'fade-slide-up 0.4s ease-out forwards' }}>
          
          <div className="w-full aspect-[4/5] rounded-2xl overflow-hidden relative bg-zinc-900 border border-zinc-800 shadow-xl group">
            <img src={preview!} alt="Analyzed" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
            
            {/* High-accuracy percentage tag */}
            <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-1.5 shadow-md">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{analysisResult.confidenceScore}% Computer Confidence</span>
            </div>
            
            {/* Overlay titles */}
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#4285F4]/20 border border-[#4285F4]/30 text-[#4285F4]">
                  {analysisResult.category}
                </span>
                <h3 className="text-xl font-bold text-white mt-2 drop-shadow-md">{analysisResult.title}</h3>
              </div>
            </div>
          </div>

          {/* AI breakdown stats */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-5 space-y-5 shadow-inner">
            <div className="flex items-start justify-between border-b border-zinc-800/80 pb-4">
              <div className="space-y-1">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold tracking-wider">AI Assessment Status</span>
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-sm">
                  <CheckCircle size={14} />
                  <span>Ready to Report</span>
                </div>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold tracking-wider mb-1">Severity Rating</span>
                <span className="text-xl font-bold text-red-500 bg-red-500/10 border border-red-500/20 px-3 py-0.5 rounded-xl">
                  {analysisResult.severity}/10
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-zinc-500 uppercase font-semibold tracking-wider">Description</span>
              <p className="text-sm text-zinc-300 leading-relaxed font-normal">
                {analysisResult.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-zinc-950/40 p-3.5 rounded-xl border border-zinc-800/60">
                <span className="block text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">Target Department</span>
                <span className="text-sm font-semibold text-zinc-200">{analysisResult.suggestedDepartment}</span>
              </div>
              <div className="bg-zinc-950/40 p-3.5 rounded-xl border border-zinc-800/60">
                <span className="block text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">Priority Metric</span>
                <span className="text-sm font-semibold text-zinc-200">{analysisResult.estimatedPriority}</span>
              </div>
            </div>
          </div>

          {/* Elegant modern replacement for old retake/send buttons */}
          <div className="flex gap-3 pt-2">
            <button 
              onClick={() => { setFile(null); setAnalysisResult(null); }}
              className="px-6 py-4 rounded-xl font-semibold text-zinc-300 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:text-white active:scale-[0.98] transition-all duration-200 text-sm tracking-tight shadow-md"
            >
              Retake
            </button>
            <button 
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 relative py-4 px-6 rounded-xl font-bold text-white bg-gradient-to-r from-[#0055FF] to-[#0033AA] hover:from-[#3377FF] hover:to-[#002288] shadow-[0_4px_20px_rgba(0,85,255,0.3)] hover:shadow-[0_4px_25px_rgba(0,85,255,0.45)] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2.5 overflow-hidden group disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {/* Shimmer overlay line */}
              <div className="animate-shimmer-effect" />
              
              {isSubmitting ? (
                <Loader2 size={18} className="animate-spin text-white" />
              ) : (
                <Send size={18} className="text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
              )}
              <span className="tracking-tight text-sm uppercase">Submit Civic Report</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
