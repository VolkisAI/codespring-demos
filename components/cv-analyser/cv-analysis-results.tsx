"use client";

/**
 * CV Analysis Results Component
 * Displays AI-generated CV analysis with scores and detailed feedback
 * Location: /components/cv-analyser/cv-analysis-results.tsx
 */

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, 
  TrendingUp, 
  CheckCircle, 
  AlertTriangle, 
  Star,
  ArrowLeft,
  Download,
  Share
} from "lucide-react";
import { SelectCV } from "@/db/schema/cv-schema";

interface CVAnalysisResultsProps {
  cv: SelectCV;
  onBack?: () => void;
}

interface AnalysisData {
  overallScore: number;
  clarityScore: number;
  skillsScore: number;
  formattingScore: number;
  impactScore: number;
  feedback: {
    strengths: string[];
    improvements: string[];
    overallSummary: string;
  };
}

export default function CVAnalysisResults({ cv, onBack }: CVAnalysisResultsProps) {
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  // Parse the analysis JSON
  useEffect(() => {
    if (cv.cvAnalysis) {
      try {
        // Clean the analysis string before parsing
        let cleanAnalysis = cv.cvAnalysis.trim();
        
        // Remove markdown code blocks if present
        if (cleanAnalysis.startsWith('```json')) {
          cleanAnalysis = cleanAnalysis.replace(/^```json\s*/, '').replace(/\s*```$/, '');
        } else if (cleanAnalysis.startsWith('```')) {
          cleanAnalysis = cleanAnalysis.replace(/^```\s*/, '').replace(/\s*```$/, '');
        }
        
        // Trim again after cleanup
        cleanAnalysis = cleanAnalysis.trim();
        
        const parsed = JSON.parse(cleanAnalysis);
        
        // Validate the parsed data has required fields
        if (parsed.overallScore !== undefined && parsed.feedback) {
          setAnalysisData(parsed);
          setParseError(null);
        } else {
          console.error("Analysis data missing required fields:", parsed);
          setParseError("Analysis data is incomplete");
        }
      } catch (error) {
        console.error("Failed to parse analysis data:", error);
        console.error("Raw analysis data:", cv.cvAnalysis);
        setParseError("Unable to parse analysis data");
      }
    }
  }, [cv.cvAnalysis]);

  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-green-600";
    if (score >= 6) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 8) return "Excellent";
    if (score >= 6) return "Good";
    if (score >= 4) return "Fair";
    return "Needs Improvement";
  };

  const renderProgressBar = (label: string, score: number, maxScore: number = 10) => {
    const percentage = (score / maxScore) * 100;
    
    return (
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium">{label}</span>
          <div className="flex items-center gap-2">
            <span className={`font-bold ${getScoreColor(score)}`}>
              {score}/{maxScore}
            </span>
            <Badge variant="outline" className="text-xs">
              {getScoreLabel(score)}
            </Badge>
          </div>
        </div>
        <Progress 
          value={percentage} 
          className="h-2"
          // Custom color based on score
          style={{
            '--progress-background': score >= 8 ? '#10b981' : score >= 6 ? '#f59e0b' : '#ef4444'
          } as any}
        />
      </div>
    );
  };

  if (!cv.cvAnalysis) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Brain className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No Analysis Available</h3>
          <p className="text-gray-500">This CV hasn't been analyzed yet.</p>
          {onBack && (
            <Button onClick={onBack} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to CV List
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (parseError || !analysisData) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {parseError || "Unable to display analysis results"}
            </AlertDescription>
          </Alert>
          
          {/* Fallback: Show raw analysis */}
          <div className="mt-4">
            <h3 className="font-semibold mb-2">Raw Analysis Data:</h3>
            <pre className="bg-gray-100 p-4 rounded-lg text-sm overflow-auto max-h-64">
              {cv.cvAnalysis}
            </pre>
          </div>
          
          {onBack && (
            <Button onClick={onBack} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to CV List
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">CV Analysis Results</h1>
          <p className="text-gray-600">{cv.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Share className="mr-2 h-4 w-4" />
            Share
          </Button>
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          {onBack && (
            <Button onClick={onBack} variant="ghost">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          )}
        </div>
      </div>

      {/* Overall Score Card */}
      <Card className="border-2 border-blue-200 bg-blue-50">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Star className="h-6 w-6 text-yellow-500" />
            Overall Score
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <div className="text-6xl font-bold text-blue-600 mb-2">
            {analysisData.overallScore}
            <span className="text-2xl text-gray-500">/10</span>
          </div>
          <Badge 
            variant="secondary" 
            className="text-lg px-4 py-1"
          >
            {getScoreLabel(analysisData.overallScore)}
          </Badge>
        </CardContent>
      </Card>

      <Tabs defaultValue="scores" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="scores">Detailed Scores</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
          <TabsTrigger value="summary">Summary</TabsTrigger>
        </TabsList>

        {/* Detailed Scores Tab */}
        <TabsContent value="scores" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Score Breakdown</CardTitle>
              <CardDescription>
                Detailed analysis across key areas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {renderProgressBar("Clarity & Structure", analysisData.clarityScore)}
              {renderProgressBar("Skills & Experience", analysisData.skillsScore)}
              {renderProgressBar("Formatting & Design", analysisData.formattingScore)}
              {renderProgressBar("Impact & Achievements", analysisData.impactScore)}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Feedback Tab */}
        <TabsContent value="feedback" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Strengths */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-700">
                  <CheckCircle className="h-5 w-5" />
                  Strengths
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {analysisData.feedback.strengths.map((strength, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{strength}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Improvements */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-700">
                  <TrendingUp className="h-5 w-5" />
                  Areas for Improvement
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {analysisData.feedback.improvements.map((improvement, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <TrendingUp className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{improvement}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Summary Tab */}
        <TabsContent value="summary">
          <Card>
            <CardHeader>
              <CardTitle>Overall Summary</CardTitle>
              <CardDescription>
                Comprehensive analysis of your CV
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                <p className="text-gray-700 leading-relaxed">
                  {analysisData.feedback.overallSummary}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Analysis Info */}
      <Card className="bg-gray-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>Analysis completed on {new Date(cv.updatedAt).toLocaleDateString()}</span>
            <span>Generated by AI CV Analyzer</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 