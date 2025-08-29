"use client";

/**
 * Upload CV Component
 * Allows users to upload PDF files for CV analysis with automatic text extraction
 * Location: /components/cv-analyser/upload-cv.tsx
 */

import { useState } from "react";
import { uploadCV } from "@/actions/cv-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Upload, FileText, CheckCircle, AlertCircle, Brain } from "lucide-react";

interface UploadCVProps {
  onUploadSuccess?: (cvId: string) => void;
}

export default function UploadCV({ onUploadSuccess }: UploadCVProps) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [extractedText, setExtractedText] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Validate file type
      if (selectedFile.type !== "application/pdf") {
        setError("Only PDF files are allowed");
        return;
      }

      // Validate file size (10MB)
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB");
        return;
      }

      setFile(selectedFile);
      setError(null);
      setSuccess(false);
      setExtractedText(null);

      // Auto-populate name if not already set
      if (!name) {
        const fileName = selectedFile.name.replace(".pdf", "");
        setName(fileName);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file || !name.trim()) {
      setError("Please select a PDF file and provide a name");
      return;
    }

    setIsUploading(true);
    setError(null);
    setUploadProgress(0);
    setCurrentStep("Uploading PDF...");

    try {
      // Simulate upload progress steps
      const steps = [
        { step: "Uploading PDF...", progress: 20 },
        { step: "Creating CV record...", progress: 40 },
        { step: "Extracting text with OCR...", progress: 70 },
        { step: "Processing complete!", progress: 100 },
      ];

      const formData = new FormData();
      formData.append("file", file);
      formData.append("name", name.trim());

      // Simulate progress through steps
      for (let i = 0; i < steps.length - 1; i++) {
        setCurrentStep(steps[i].step);
        setUploadProgress(steps[i].progress);
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const result = await uploadCV(formData);

      // Final step
      setCurrentStep(steps[steps.length - 1].step);
      setUploadProgress(steps[steps.length - 1].progress);

      if (result.success && result.cvId) {
        setSuccess(true);
        setExtractedText(result.extractedText || null);
        setFile(null);
        setName("");
        
        // Reset file input
        const fileInput = document.getElementById("cv-file") as HTMLInputElement;
        if (fileInput) fileInput.value = "";
        
        // Call success callback
        onUploadSuccess?.(result.cvId);
        
        // Reset success state after 5 seconds
        setTimeout(() => {
          setSuccess(false);
          setUploadProgress(0);
          setCurrentStep("");
          setExtractedText(null);
        }, 5000);
      } else {
        if (result.error?.includes("text extraction failed")) {
          // Partial success - CV uploaded but OCR failed
          setError(result.error);
          // Still call success callback since CV was created
          if (result.cvId) {
            onUploadSuccess?.(result.cvId);
          }
        } else {
          setError(result.error || "Upload failed");
        }
        setUploadProgress(0);
        setCurrentStep("");
      }
    } catch (err) {
      setError("An unexpected error occurred");
      setUploadProgress(0);
      setCurrentStep("");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Upload Your CV
        </CardTitle>
        <CardDescription>
          Upload your resume as a PDF file. Text will be automatically extracted and ready for AI analysis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* CV Name Input */}
          <div className="space-y-2">
            <Label htmlFor="cv-name">CV Name</Label>
            <Input
              id="cv-name"
              type="text"
              placeholder="e.g., My Resume 2024"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isUploading}
              className="w-full"
            />
          </div>

          {/* File Upload */}
          <div className="space-y-2">
            <Label htmlFor="cv-file">PDF File</Label>
            <div className="relative">
              <Input
                id="cv-file"
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                disabled={isUploading}
                className="w-full"
              />
              {file && (
                <div className="mt-2 p-3 bg-gray-50 rounded-lg border">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <FileText className="h-4 w-4" />
                    <span>{file.name}</span>
                    <span className="text-gray-400">
                      ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Upload Progress */}
          {isUploading && (
            <div className="space-y-2">
              <Label>Processing Progress</Label>
              <Progress value={uploadProgress} className="w-full" />
              <p className="text-sm text-gray-600 text-center flex items-center justify-center gap-2">
                {uploadProgress < 100 ? (
                  <>
                    <Brain className="h-4 w-4 animate-pulse" />
                    {currentStep}
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    {currentStep}
                  </>
                )}
              </p>
            </div>
          )}

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Success Alert */}
          {success && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-700">
                <div className="space-y-2">
                  <p>CV uploaded and text extracted successfully!</p>
                  {extractedText && (
                    <p className="text-sm">
                      Extracted {extractedText.length} characters of text. Ready for AI analysis!
                    </p>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={!file || !name.trim() || isUploading}
            className="w-full"
          >
            {isUploading ? (
              <>
                <Brain className="mr-2 h-4 w-4 animate-pulse" />
                Processing...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Upload & Extract Text
              </>
            )}
          </Button>

          {/* Process Info */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium text-blue-800 mb-2">What happens next?</h4>
            <div className="text-sm text-blue-700 space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                <span>PDF uploaded securely</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                <span>Text automatically extracted via OCR</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                <span>Ready for AI analysis and scoring</span>
              </div>
            </div>
          </div>

          {/* File Requirements */}
          <div className="text-sm text-gray-500 space-y-1">
            <p><strong>Requirements:</strong></p>
            <ul className="list-disc list-inside space-y-1">
              <li>PDF format only</li>
              <li>Maximum file size: 10MB</li>
              <li>Clear, readable text recommended for best OCR results</li>
            </ul>
          </div>
        </form>
      </CardContent>
    </Card>
  );
} 