"use client";

/**
 * CV Analyser Page
 * Main dashboard page for CV analysis featuring upload, list management, and results display
 * Location: /app/dashboard/cv-analyser/page.tsx
 */

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Brain, Upload, FileText, BarChart3 } from "lucide-react";

import UploadCV from "@/components/cv-analyser/upload-cv";
import CVList from "@/components/cv-analyser/cv-list";
import CVAnalysisResults from "@/components/cv-analyser/cv-analysis-results";
import { SelectCV } from "@/db/schema/cv-schema";

export default function CVAnalyserPage() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedCV, setSelectedCV] = useState<SelectCV | null>(null);
  const [activeTab, setActiveTab] = useState("upload");

  const handleUploadSuccess = (cvId: string) => {
    // Refresh the CV list
    setRefreshTrigger(prev => prev + 1);
    // Switch to the manage tab to show the uploaded CV
    setActiveTab("manage");
  };

  const handleSelectCV = (cv: SelectCV) => {
    setSelectedCV(cv);
    setActiveTab("results");
  };

  const handleBackToList = () => {
    setSelectedCV(null);
    setActiveTab("manage");
  };

  return (
    <main className="p-6 md:p-10 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
          <Brain className="h-8 w-8 text-blue-600" />
          CV Analyser
        </h1>
        <p className="text-gray-600">
          Upload your CV and get detailed AI-powered analysis with actionable feedback
        </p>
      </div>

      {selectedCV ? (
        // Results View
        <CVAnalysisResults cv={selectedCV} onBack={handleBackToList} />
      ) : (
        // Main Tabs View
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Upload CV
            </TabsTrigger>
            <TabsTrigger value="manage" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Manage CVs
            </TabsTrigger>
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
          </TabsList>

          {/* Upload Tab */}
          <TabsContent value="upload" className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold mb-2">Upload Your CV</h2>
              <p className="text-gray-600">
                Start by uploading your resume in PDF format for comprehensive analysis
              </p>
            </div>
            
            <UploadCV onUploadSuccess={handleUploadSuccess} />
            
            {/* How it works section */}
            <Card className="mt-8">
              <CardHeader>
                <CardTitle>How It Works</CardTitle>
                <CardDescription>
                  Our AI-powered CV analysis process in simple steps
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="text-center space-y-2">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Upload className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="font-semibold">1. Upload</h3>
                    <p className="text-sm text-gray-600">
                      Upload your CV in PDF format with clear, readable text
                    </p>
                  </div>
                  
                  <div className="text-center space-y-2">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <FileText className="h-6 w-6 text-green-600" />
                    </div>
                    <h3 className="font-semibold">2. Extract & Analyze</h3>
                    <p className="text-sm text-gray-600">
                      Our AI extracts text and analyzes content, structure, and impact
                    </p>
                  </div>
                  
                  <div className="text-center space-y-2">
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <BarChart3 className="h-6 w-6 text-purple-600" />
                    </div>
                    <h3 className="font-semibold">3. Get Feedback</h3>
                    <p className="text-sm text-gray-600">
                      Receive detailed scores and actionable improvement suggestions
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Manage CVs Tab */}
          <TabsContent value="manage" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold mb-2">Manage Your CVs</h2>
                <p className="text-gray-600">
                  View, analyze, and manage all your uploaded CVs
                </p>
              </div>
              <Button 
                onClick={() => setActiveTab("upload")}
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                Upload New CV
              </Button>
            </div>
            
            <CVList 
              refreshTrigger={refreshTrigger} 
              onSelectCV={handleSelectCV}
            />
          </TabsContent>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold mb-2">Analysis Overview</h2>
              <p className="text-gray-600">
                Summary of your CV analysis activity and insights
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total CVs</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">-</div>
                  <p className="text-xs text-muted-foreground">CVs uploaded</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Analyzed</CardTitle>
                  <Brain className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">-</div>
                  <p className="text-xs text-muted-foreground">CVs analyzed</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg. Score</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">-</div>
                  <p className="text-xs text-muted-foreground">Out of 10</p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>
                  Your latest CV analysis activities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-gray-500 py-8">
                  No recent activity. Upload and analyze your first CV to see activity here.
                </p>
              </CardContent>
            </Card>

            {/* Tips Card */}
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-blue-800">💡 Pro Tips</CardTitle>
              </CardHeader>
              <CardContent className="text-blue-700">
                <ul className="space-y-2 text-sm">
                  <li>• Ensure your PDF has clear, selectable text for better OCR results</li>
                  <li>• Include quantifiable achievements and metrics in your CV</li>
                  <li>• Use standard fonts and formatting for optimal analysis</li>
                  <li>• Update your CV based on AI feedback and re-analyze for improvements</li>
                </ul>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </main>
  );
} 