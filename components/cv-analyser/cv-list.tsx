"use client";

/**
 * CV List Component
 * Displays user's uploaded CVs with analysis status and actions
 * Location: /components/cv-analyser/cv-list.tsx
 */

import { useState, useEffect } from "react";
import { getUserCVs, deleteCV, analyzeCV } from "@/actions/cv-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  FileText, 
  Brain, 
  Trash2, 
  Eye, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Loader2,
  ScanText
} from "lucide-react";
import { SelectCV } from "@/db/schema/cv-schema";

interface CVListProps {
  refreshTrigger?: number;
  onSelectCV?: (cv: SelectCV) => void;
}

export default function CVList({ refreshTrigger, onSelectCV }: CVListProps) {
  const [cvs, setCvs] = useState<SelectCV[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingStates, setProcessingStates] = useState<{
    [key: string]: {
      analyzing?: boolean;
      deleting?: boolean;
    }
  }>({});

  const loadCVs = async () => {
    try {
      setLoading(true);
      setError(null);
      const userCVs = await getUserCVs();
      setCvs(userCVs);
    } catch (err) {
      setError("Failed to load CVs");
      console.error("Load CVs error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCVs();
  }, [refreshTrigger]);

  const updateProcessingState = (cvId: string, updates: any) => {
    setProcessingStates(prev => ({
      ...prev,
      [cvId]: { ...prev[cvId], ...updates }
    }));
  };

  const handleAnalyzeCV = async (cv: SelectCV) => {
    updateProcessingState(cv.id, { analyzing: true });
    
    try {
      const result = await analyzeCV(cv.id);
      
      if (result.success) {
        await loadCVs(); // Refresh the list
      } else {
        setError(result.error || "Failed to analyze CV");
      }
    } catch (err) {
      setError("Failed to analyze CV");
    } finally {
      updateProcessingState(cv.id, { analyzing: false });
    }
  };

  const handleDeleteCV = async (cv: SelectCV) => {
    if (!confirm(`Are you sure you want to delete "${cv.name}"?`)) {
      return;
    }

    updateProcessingState(cv.id, { deleting: true });
    
    try {
      const result = await deleteCV(cv.id);
      
      if (result.success) {
        await loadCVs(); // Refresh the list
      } else {
        setError(result.error || "Failed to delete CV");
      }
    } catch (err) {
      setError("Failed to delete CV");
    } finally {
      updateProcessingState(cv.id, { deleting: false });
    }
  };

  const getStatusBadge = (cv: SelectCV) => {
    if (cv.cvAnalysis) {
      return <Badge variant="default" className="bg-green-100 text-green-800">Complete</Badge>;
    } else if (cv.extractedText) {
      return <Badge variant="secondary">Ready for Analysis</Badge>;
    } else {
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700">Processing</Badge>;
    }
  };

  const getNextAction = (cv: SelectCV) => {
    const states = processingStates[cv.id] || {};
    
    if (cv.cvAnalysis) {
      return (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onSelectCV?.(cv)}
          className="flex items-center gap-2"
        >
          <Eye className="h-4 w-4" />
          View Results
        </Button>
      );
    } else if (cv.extractedText) {
      return (
        <Button
          onClick={() => handleAnalyzeCV(cv)}
          disabled={states.analyzing}
          size="sm"
          className="flex items-center gap-2"
        >
          {states.analyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Brain className="h-4 w-4" />
              Analyze CV
            </>
          )}
        </Button>
      );
    } else {
      return (
        <Button
          disabled
          variant="ghost"
          size="sm"
          className="flex items-center gap-2 text-gray-500"
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          Processing...
        </Button>
      );
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Loading CVs...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {cvs.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No CVs uploaded yet</h3>
            <p className="text-gray-500">Upload your first CV to get started with analysis</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Your CVs ({cvs.length})</h3>
          {cvs.map((cv) => {
            const states = processingStates[cv.id] || {};
            
            return (
              <Card key={cv.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <FileText className="h-5 w-5 text-blue-600" />
                        <h4 className="font-semibold">{cv.name}</h4>
                        {getStatusBadge(cv)}
                      </div>
                      
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>Uploaded: {new Date(cv.createdAt).toLocaleDateString()}</p>
                        {cv.extractedText && (
                          <p className="flex items-center gap-1">
                            <CheckCircle className="h-3 w-3 text-green-600" />
                            Text extracted ({cv.extractedText.length} characters)
                          </p>
                        )}
                        {cv.cvAnalysis && (
                          <p className="flex items-center gap-1">
                            <CheckCircle className="h-3 w-3 text-green-600" />
                            Analysis complete
                          </p>
                        )}
                        {!cv.extractedText && (
                          <p className="flex items-center gap-1 text-yellow-600">
                            <Clock className="h-3 w-3" />
                            Text extraction in progress
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {getNextAction(cv)}
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteCV(cv)}
                        disabled={states.deleting}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        {states.deleting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
} 