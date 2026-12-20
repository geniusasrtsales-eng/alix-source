import React, { useState } from 'react';
import { X, ShieldAlert, Check } from 'lucide-react';
import { api } from '../services/api.js';

interface ReportModalProps {
  targetType: string;
  targetId: string;
  onClose: () => void;
}

const REPORT_REASONS = [
  'Inappropriate or offensive content',
  'Harassment or bullying',
  'Spam or fake account',
  'Intellectual property / copyright',
  'Hate speech or discrimination',
  'Misinformation',
  'Other safety concern',
];

export const ReportModal: React.FC<ReportModalProps> = ({ targetType, targetId, onClose }) => {
  const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.submitReport({
        target_type: targetType,
        target_id: targetId,
        reason: selectedReason,
        details: details.trim() || null,
      });
      setIsDone(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      alert(err.message || 'Failed to submit report');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-alix-navy w-full max-w-md rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder overflow-hidden shadow-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-alix-lightBorder dark:border-alix-darkBorder mb-4">
          <div className="flex items-center gap-2 font-bold text-rose-500">
            <ShieldAlert className="w-5 h-5" />
            <span>Report Content</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {isDone ? (
          <div className="py-8 flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>
            <h4 className="font-bold text-lg text-slate-900 dark:text-white">Report Submitted</h4>
            <p className="text-sm text-slate-500">
              Thank you for helping keep ALIX a safe and creative space.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">
                Why are you reporting this?
              </label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {REPORT_REASONS.map((r) => (
                  <label
                    key={r}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-sm cursor-pointer transition-colors ${
                      selectedReason === r
                        ? 'border-alix-emerald bg-alix-emerald/5 text-slate-900 dark:text-white font-medium'
                        : 'border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reason"
                      value={r}
                      checked={selectedReason === r}
                      onChange={() => setSelectedReason(r)}
                      className="accent-alix-emerald"
                    />
                    <span>{r}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                Additional Details (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="Provide any additional context..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl bg-rose-600 text-white font-semibold text-sm shadow hover:bg-rose-700 disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
