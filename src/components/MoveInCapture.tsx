'use client';

import React, { useState } from 'react';
import { Camera, CheckCircle, AlertTriangle, ShieldCheck, Share2, Upload, Loader2, ArrowRight, X, Edit3 } from 'lucide-react';
import { MoveInReport, RoomInspection, RoomType } from '@/lib/types';

interface MoveInCaptureProps {
  report: MoveInReport;
  onUpdateReport: (updated: MoveInReport) => void;
  onProceedToMoveOut: () => void;
}

const ROOM_OPTIONS: RoomType[] = ['Living Room', 'Master Bedroom', 'Kitchen', 'Bathroom', 'Balcony'];

export function MoveInCapture({ report, onUpdateReport, onProceedToMoveOut }: MoveInCaptureProps) {
  const [activeRoom, setActiveRoom] = useState<RoomType>('Living Room');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [roomNotes, setRoomNotes] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [editingDetails, setEditingDetails] = useState(false);

  const currentRoomInspection = report.rooms.find(r => r.roomType === activeRoom);

  const compressImageFile = (file: File): Promise<string | null> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 1024;
          let width = img.width;
          let height = img.height;

          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          } else {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = event.target?.result as string;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fileList = Array.from(files);
    e.target.value = '';

    const compressed = (await Promise.all(fileList.map(compressImageFile))).filter(
      (x): x is string => Boolean(x)
    );
    if (compressed.length > 0) {
      addPhotosToRoom(activeRoom, compressed);
      setErrorMsg(null);
    }
  };

  const addPhotosToRoom = (room: RoomType, newPhotos: string[]) => {
    const existing = report.rooms.find(r => r.roomType === room);
    let updatedRooms: RoomInspection[];

    if (existing) {
      updatedRooms = report.rooms.map(r =>
        r.roomType === room ? { ...r, photos: [...r.photos, ...newPhotos] } : r
      );
    } else {
      const newRoom: RoomInspection = {
        id: `room-${Date.now()}`,
        roomType: room,
        capturedAt: new Date().toISOString(),
        photos: newPhotos,
        items: [],
        overallStatus: 'Fair Wear & Tear',
        aiConfidence: 0.94,
      };
      updatedRooms = [...report.rooms, newRoom];
    }

    onUpdateReport({ ...report, rooms: updatedRooms });
  };

  const removePhotoFromRoom = (room: RoomType, photoIdx: number) => {
    const updatedRooms = report.rooms.map(r => {
      if (r.roomType !== room) return r;
      const nextPhotos = r.photos.filter((_, i) => i !== photoIdx);
      return { ...r, photos: nextPhotos };
    });
    onUpdateReport({ ...report, rooms: updatedRooms });
  };

  const runAiAnalysis = async () => {
    if (!currentRoomInspection?.photos || currentRoomInspection.photos.length === 0) {
      setErrorMsg(`Please upload at least 1 photo for ${activeRoom} first.`);
      return;
    }

    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/analyze-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomType: activeRoom,
          photos: currentRoomInspection.photos,
          notes: roomNotes,
          propertyAddress: report.propertyAddress,
        }),
      });

      const json = await res.json();
      if (json.success && json.data) {
        const updatedRooms = [...report.rooms];
        const existingIdx = updatedRooms.findIndex(r => r.roomType === activeRoom);

        const roomData: RoomInspection = {
          id: existingIdx >= 0 ? updatedRooms[existingIdx].id : `room-${Date.now()}`,
          roomType: activeRoom,
          capturedAt: new Date().toISOString(),
          photos: currentRoomInspection.photos,
          notes: roomNotes,
          items: json.data.items || [],
          overallStatus: json.data.overallStatus || 'Fair Wear & Tear',
          aiConfidence: json.data.aiConfidence || 0.94,
        };

        if (existingIdx >= 0) {
          updatedRooms[existingIdx] = roomData;
        } else {
          updatedRooms.push(roomData);
        }

        const prevTokens = report.tokenUsage || { promptTokens: 0, completionTokens: 0, savedByCavemanPercent: 68 };
        const updatedTokenUsage = json.tokenStats
          ? {
              promptTokens: prevTokens.promptTokens + (json.tokenStats.promptTokens || 0),
              completionTokens: prevTokens.completionTokens + (json.tokenStats.completionTokens || 0),
              savedByCavemanPercent: json.tokenStats.savedByCavemanPercent || 68,
            }
          : report.tokenUsage;

        onUpdateReport({ ...report, rooms: updatedRooms, tokenUsage: updatedTokenUsage });
      } else {
        setErrorMsg(json.error || 'Failed to analyze room photos. Please try again.');
      }
    } catch (err) {
      console.error('Failed to run AI room analysis:', err);
      setErrorMsg('Network error while analyzing room photo. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const copyShareLink = () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/report/${report.id}`;
    navigator.clipboard.writeText(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Step Flow Guide */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-900">
        <div>
          <span className="font-bold">How Step 1 (Move-In) Works: </span>
          <span>1. Upload room photos (or delete/replace demo photos with ×) → 2. Click <b>Inspect with Gemini Vision</b> → 3. Share link with landlord → 4. Proceed to Move-Out Checker.</span>
        </div>
      </div>

      {/* Property Context Banner */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <h2 className="text-lg font-bold text-slate-900">{report.propertyAddress}</h2>
              {report.landlordAcknowledged && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center">
                  <CheckCircle className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  Landlord Acknowledged
                </span>
              )}
              <button
                onClick={() => setEditingDetails(!editingDetails)}
                className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200"
              >
                <Edit3 className="w-3 h-3 mr-1" />
                {editingDetails ? 'Done' : 'Edit Info'}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Tenant: <span className="font-semibold text-slate-700">{report.tenantName}</span> · Landlord: <span className="font-semibold text-slate-700">{report.landlordName}</span> · Security Deposit: <span className="font-semibold text-emerald-700">₹{report.depositAmount.toLocaleString('en-IN')}</span>
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={copyShareLink}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center space-x-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-600" />
              <span>{shareCopied ? 'Link Copied!' : 'Share Baseline Link'}</span>
            </button>
            <button
              onClick={onProceedToMoveOut}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white flex items-center space-x-1.5 shadow-sm transition-all"
            >
              <span>Step 2: Move-Out Checker</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {editingDetails && (
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs">
            <input
              type="text"
              value={report.propertyAddress}
              onChange={(e) => onUpdateReport({ ...report, propertyAddress: e.target.value })}
              placeholder="Flat Address"
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="text"
              value={report.tenantName}
              onChange={(e) => onUpdateReport({ ...report, tenantName: e.target.value })}
              placeholder="Tenant Name"
              className="px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="text"
              value={report.landlordName}
              onChange={(e) => onUpdateReport({ ...report, landlordName: e.target.value })}
              placeholder="Landlord Name"
              className="px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="number"
              value={report.depositAmount}
              onChange={(e) => onUpdateReport({ ...report, depositAmount: Number(e.target.value) || 0 })}
              placeholder="Deposit (₹)"
              className="px-3 py-2 rounded-xl border border-slate-200 font-mono"
            />
            <input
              type="date"
              value={report.leaseStartDate}
              onChange={(e) => onUpdateReport({ ...report, leaseStartDate: e.target.value })}
              title="Lease Start Date"
              className="px-3 py-2 rounded-xl border border-slate-200 font-mono"
            />
          </div>
        )}
      </div>

      {/* Room Selector Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
        {ROOM_OPTIONS.map(room => {
          const inspected = report.rooms.some(r => r.roomType === room && r.items.length > 0);
          return (
            <button
              key={room}
              onClick={() => setActiveRoom(room)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeRoom === room
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{room}</span>
              {inspected && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
          );
        })}
      </div>

      {/* Main Room Inspection Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center">
                <Camera className="w-4 h-4 mr-1.5 text-brand-600" />
                {activeRoom} Move-In Photos ({currentRoomInspection?.photos.length || 0})
              </h3>
              <label className="cursor-pointer text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1 bg-brand-50 hover:bg-brand-100 px-2.5 py-1 rounded-lg transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 min-h-[160px]">
              {currentRoomInspection?.photos && currentRoomInspection.photos.length > 0 ? (
                currentRoomInspection.photos.map((imgUrl, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                    <img
                      src={imgUrl}
                      alt={`${activeRoom} photo ${idx + 1}`}
                      className="w-full h-36 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhotoFromRoom(activeRoom, idx)}
                      title="Delete photo"
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-md transition-transform hover:scale-105"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <span className="absolute bottom-1.5 left-1.5 text-[10px] font-mono bg-black/70 text-white px-1.5 py-0.5 rounded">
                      Move-In #{idx + 1}
                    </span>
                  </div>
                ))
              ) : (
                <div className="col-span-2 border-2 border-dashed border-slate-200 rounded-xl p-6 text-center text-slate-400 flex flex-col items-center justify-center">
                  <Camera className="w-8 h-8 mb-2 text-slate-300" />
                  <p className="text-xs font-medium">No photos yet for {activeRoom}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Click &apos;Upload Photo&apos; above to add room photos</p>
                </div>
              )}
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tenant Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Existing hairline crack near curtain rod, nail holes near AC"
                value={roomNotes}
                onChange={(e) => setRoomNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>

            {errorMsg && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            <button
              onClick={runAiAnalysis}
              disabled={analyzing || !currentRoomInspection?.photos?.length}
              className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-emerald-600 hover:from-brand-500 hover:to-emerald-500 text-white text-xs font-bold flex items-center justify-center space-x-2 shadow-md disabled:opacity-50 transition-all"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Gemini 4 Hydrogen Vision Inspecting...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Inspect with Gemini Vision</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm min-h-[350px]">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Move-In Condition Findings</h3>
                <p className="text-xs text-slate-500">Dated timestamp record locked into baseline</p>
              </div>
              {currentRoomInspection && (
                <div className="text-right">
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    currentRoomInspection.overallStatus === 'Pristine'
                      ? 'bg-emerald-100 text-emerald-800'
                      : currentRoomInspection.overallStatus === 'Fair Wear & Tear'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {currentRoomInspection.overallStatus}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                    AI Confidence: {Math.round(currentRoomInspection.aiConfidence * 100)}%
                  </p>
                </div>
              )}
            </div>

            {currentRoomInspection?.items && currentRoomInspection.items.length > 0 ? (
              <div className="space-y-2.5">
                {currentRoomInspection.items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-3 hover:bg-slate-100/80 transition-colors"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          {item.category}
                        </span>
                        {item.locationDetails && (
                          <span className="text-[11px] text-slate-500 font-medium">
                            · {item.locationDetails}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-800 mt-1">{item.description}</p>
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-1 rounded-md whitespace-nowrap ${
                      item.severity === 'Good'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.severity === 'Normal Wear & Tear'
                        ? 'bg-amber-100 text-amber-800'
                        : item.severity === 'Pre-existing Blemish'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {item.severity}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400">
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-xs font-medium">No items scanned yet for {activeRoom}</p>
                <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                  Upload a photo and click &apos;Inspect with Gemini Vision&apos; to automatically extract fixtures and pre-existing blemishes.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
