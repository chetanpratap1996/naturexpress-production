'use client';

import React, { useState, useCallback } from 'react';
import type { SatelliteVerification } from '@/types';
import {
  Map,
  Satellite,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  ArrowLeft,
  Download,
  Info,
  Calendar,
  Target,
  TrendingDown,
} from 'lucide-react';
import { jsPDF } from 'jspdf';

interface Props {
  onBack: () => void;
}

type PlotSize = 'Small' | 'Large';

const STORAGE_KEY = 'naturexpress_satellite_checks';
const MAX_HISTORY = 20;

const SatelliteChecker: React.FC<Props> = ({ onBack }) => {
  const [plotSize, setPlotSize] = useState<PlotSize>('Small');
  const [inputData, setInputData] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [result, setResult] = useState<SatelliteVerification | null>(null);
  const [error, setError] = useState<string | null>(null);

  /* =========================================================
     VALIDATION
  ========================================================== */

  const validateInput = useCallback((data: string, size: PlotSize): boolean => {
    if (!data.trim()) {
      setError('Please enter GPS coordinates or GeoJSON data.');
      return false;
    }

    if (size === 'Small') {
      const coordMatch = data.match(/-?\d+(\.\d+)?/g);
      if (!coordMatch || coordMatch.length < 2) {
        setError(
          'Invalid format. Expected: "Latitude, Longitude" (e.g., -12.45, 45.32)'
        );
        return false;
      }

      const lat = parseFloat(coordMatch[0]);
      const lng = parseFloat(coordMatch[1]);

      if (
        Number.isNaN(lat) ||
        Number.isNaN(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        setError('Coordinates out of range. Lat: -90 to 90, Lng: -180 to 180.');
        return false;
      }
    } else {
      try {
        const json = JSON.parse(data);
        if (!json || typeof json !== 'object') {
          setError('Invalid GeoJSON structure.');
          return false;
        }
      } catch {
        setError('Invalid JSON format. Please check GeoJSON syntax.');
        return false;
      }
    }

    return true;
  }, []);

  /* =========================================================
     MOCK ANALYSIS (Replace with real API)
  ========================================================== */

  const mockSatelliteAnalysis = async (
    data: string,
    size: PlotSize
  ): Promise<SatelliteVerification> => {
    await new Promise((resolve) => setTimeout(resolve, 2500));

    let coordinates = { lat: 0, lng: 0 };

    if (size === 'Small') {
      const coordMatch = data.match(/-?\d+(\.\d+)?/g);
      if (coordMatch && coordMatch.length >= 2) {
        coordinates = {
          lat: parseFloat(coordMatch[0]),
          lng: parseFloat(coordMatch[1]),
        };
      }
    }

    const randomFactor = Math.random();
    const deforestationDetected = randomFactor < 0.35;
    const riskScore = deforestationDetected
      ? Math.floor(randomFactor * 40 + 60)
      : Math.floor(randomFactor * 30);

    const confidence = Math.floor(Math.random() * 15 + 85);
    const forestCoverChange = deforestationDetected
      ? Math.floor(Math.random() * 20 + 5)
      : 0;

    const alertLevel: 'none' | 'warning' | 'critical' =
      riskScore >= 70 ? 'critical' : riskScore >= 40 ? 'warning' : 'none';

    return {
      id: `sat-${Date.now()}`,
      farmerId: 'mock-id',
      farmerName: 'Mock Farmer',
      latitude: coordinates.lat,
      longitude: coordinates.lng,
      status: deforestationDetected ? 'risk' : 'compliant',
      coordinates,
      verificationDate: new Date().toISOString(),
      deforestationDetected,
      riskScore,
      confidence,
      forestCoverChange: forestCoverChange || undefined,
      satelliteProvider: 'Sentinel',
      imageDate: new Date().toISOString(),
      imageUrl: undefined,
      alertLevel,
      createdAt: new Date().toISOString(),
      details: {
        analysisDate: new Date().toISOString(),
        changeDetected: deforestationDetected,
        landCoverType: deforestationDetected
          ? 'Forest Loss Detected'
          : 'Stable Forest Cover',
        vegetationIndex: confidence,
        imageResolution: '30m',
        description: deforestationDetected
          ? 'Forest canopy loss detected.'
          : 'No significant forest loss detected.',
      },
    };
  };

  /* =========================================================
     HANDLERS
  ========================================================== */

  const saveToHistory = (analysis: SatelliteVerification) => {
    try {
      const existing = localStorage.getItem(STORAGE_KEY);
      const history: SatelliteVerification[] = existing
        ? JSON.parse(existing)
        : [];

      const updated = [analysis, ...history].slice(0, MAX_HISTORY);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error('History save failed:', err);
    }
  };

  const handleAnalyze = async () => {
    if (!validateInput(inputData, plotSize)) return;

    setError(null);
    setIsAnalyzing(true);
    setResult(null);

    try {
      const analysis = await mockSatelliteAnalysis(inputData, plotSize);
      setResult(analysis);
      saveToHistory(analysis);
    } catch (err) {
      console.error(err);
      setError('Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  /* =========================================================
     PDF GENERATION (SAFE VERSION)
  ========================================================== */

  const handleDownloadReport = () => {
    if (!result) return;

    const doc = new jsPDF();
    const margin = 20;
    let y = 30;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Satellite Deforestation Report', margin, y);

    y += 15;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    doc.text(`Verification ID: ${result.id}`, margin, y);
    y += 6;

    doc.text(
      `Coordinates: ${
        result.coordinates
          ? `${result.coordinates.lat.toFixed(6)}, ${result.coordinates.lng.toFixed(6)}`
          : 'N/A'
      }`,
      margin,
      y
    );
    y += 6;

    doc.text(`Risk Score: ${result.riskScore ?? 0}/100`, margin, y);
    y += 6;

    doc.text(
      `Alert Level: ${(result.alertLevel || 'none').toUpperCase()}`,
      margin,
      y
    );
    y += 6;

    doc.text(`Confidence: ${result.confidence ?? 0}%`, margin, y);
    y += 10;

    doc.setFont('helvetica', 'bold');
    doc.text('Details:', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    const description =
      result.details?.description || 'No analysis details available.';

    const lines = doc.splitTextToSize(description, 170);
    doc.text(lines, margin, y);

    doc.save(`Satellite_Report_${result.id}.pdf`);
  };

  /* =========================================================
     UI HELPERS
  ========================================================== */

  const getStatusIcon = () =>
    result?.deforestationDetected ? (
      <XCircle className="text-red-600" size={36} />
    ) : (
      <CheckCircle className="text-green-600" size={36} />
    );

  /* =========================================================
     RENDER
  ========================================================== */

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 hover:text-green-600"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <div className="flex items-center gap-4">
          <Satellite className="text-green-600" size={36} />
          <h1 className="text-3xl font-bold">
            Satellite Deforestation Checker
          </h1>
        </div>

        {/* Input */}
        <div className="bg-white p-6 rounded-xl shadow">
          {error && (
            <div className="mb-4 text-red-600 flex items-center gap-2">
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          <textarea
            className="w-full border rounded-lg p-3 text-sm font-mono"
            placeholder="Enter coordinates or GeoJSON"
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
          />

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="mt-4 bg-green-600 text-white px-6 py-3 rounded-lg flex items-center gap-2"
          >
            {isAnalyzing ? <Loader2 className="animate-spin" /> : <Satellite />}
            Analyze
          </button>
        </div>

        {/* Results */}
        {result && (
          <div className="bg-white p-6 rounded-xl shadow space-y-6">
            <div className="flex items-center gap-4">
              {getStatusIcon()}
              <h2 className="text-xl font-bold">
                {result.deforestationDetected
                  ? 'Deforestation Detected'
                  : 'No Deforestation Detected'}
              </h2>
            </div>

            <div className="space-y-3">
              {result.forestCoverChange &&
                result.forestCoverChange > 0 && (
                  <p>
                    Forest Cover Change:{' '}
                    <strong>{result.forestCoverChange}%</strong>
                  </p>
                )}

              {result.details && (
                <p className="text-sm text-gray-600">
                  {result.details.description ||
                    JSON.stringify(result.details, null, 2)}
                </p>
              )}
            </div>

            <button
              onClick={handleDownloadReport}
              className="bg-gray-900 text-white px-6 py-3 rounded-lg flex items-center gap-2"
            >
              <Download size={16} />
              Download PDF
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SatelliteChecker;
