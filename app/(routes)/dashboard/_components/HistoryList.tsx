"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Stethoscope, Calendar, Clock, Activity, Loader2 } from "lucide-react";
import AddNewSessionDialog from "./AddNewSessionDialog";
import { useUser } from "@clerk/nextjs";
import axios from "axios";
import Link from "next/link";

export default function HistoryList() {
  const { user } = useUser();
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    if (user) fetchHistory();
  }, [user]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/session-history");
      setHistoryList(res.data || []);
    } catch (error) {
      console.error("Failed to fetch history:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 my-8 flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <span className="ml-3 text-gray-500">Loading consultations...</span>
      </div>
    );
  }

  if (historyList.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 my-8">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="relative mb-6">
            <div className="bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full p-8">
              <Stethoscope className="w-20 h-20 text-blue-600" />
            </div>
            <div className="absolute -bottom-2 -right-2 bg-green-500 rounded-full p-2">
              <Activity className="w-6 h-6 text-white" />
            </div>
          </div>

          <h3 className="text-2xl font-bold text-gray-800 mb-2">
            No Recent Consultations
          </h3>
          <p className="text-gray-600 mb-6 text-center max-w-md">
            It looks like you haven't consulted with any doctors yet.
            Start your first consultation to get AI-powered medical assistance.
          </p>

          <Button
            onClick={() => setDialogOpen(true)}
            className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg transition-all"
          >
            + Start Consultation
          </Button>

          <AddNewSessionDialog
            open={dialogOpen}
            onClose={() => {
              setDialogOpen(false);
              fetchHistory(); // refresh after new session
            }}
          />

          <div className="grid grid-cols-3 gap-6 mt-8 pt-8 border-t border-gray-200 w-full max-w-2xl">
            <div className="text-center">
              <div className="bg-blue-50 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-2">
                <Stethoscope className="w-6 h-6 text-blue-600" />
              </div>
              <p className="text-sm text-gray-600">AI Diagnosis</p>
            </div>
            <div className="text-center">
              <div className="bg-green-50 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-2">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
              <p className="text-sm text-gray-600">24/7 Available</p>
            </div>
            <div className="text-center">
              <div className="bg-purple-50 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-2">
                <Clock className="w-6 h-6 text-purple-600" />
              </div>
              <p className="text-sm text-gray-600">Instant Results</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="my-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-semibold text-gray-800">Recent Consultations</h3>
        <Button
          onClick={() => setDialogOpen(true)}
          className="bg-black hover:bg-gray-800 text-white"
        >
          + New Consultation
        </Button>
      </div>

      <div className="grid gap-4">
        {historyList.map((session, index) => {
          const messages = Array.isArray(session.messages) ? session.messages : [];
          const lastMessage = messages[messages.length - 1];
          const preview = lastMessage?.content || lastMessage?.text || "No messages yet";

          return (
            <div
              key={session.id || index}
              className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="bg-blue-100 rounded-full p-3 shrink-0">
                    <Stethoscope className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-lg text-gray-800">
                      Session #{session.sessionId?.slice(0, 8) || index + 1}
                    </h4>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                      {typeof preview === "string"
                        ? preview.slice(0, 80) + (preview.length > 80 ? "..." : "")
                        : "Consultation in progress"}
                    </p>
                    <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(session.createdAt).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(session.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <span className="bg-blue-50 text-blue-600 text-xs px-2 py-0.5 rounded-full">
                        {messages.length} message{messages.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                </div>
                <Link href={`/session/${session.sessionId}`}>
                  <Button variant="outline" size="sm">
                    View Details
                  </Button>
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <AddNewSessionDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          fetchHistory();
        }}
      />
    </div>
  );
}