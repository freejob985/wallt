import React from 'react';
import { DivideIcon as LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'indigo';
  highlight?: boolean;
}

const colorClasses = {
  blue: 'bg-blue-500 text-blue-600 bg-blue-50',
  green: 'bg-green-500 text-green-600 bg-green-50',
  purple: 'bg-purple-500 text-purple-600 bg-purple-50',
  orange: 'bg-orange-500 text-orange-600 bg-orange-50',
  red: 'bg-red-500 text-red-600 bg-red-50',
  indigo: 'bg-indigo-500 text-indigo-600 bg-indigo-50'
};

export function StatCard({ title, value, icon: Icon, color, highlight }: StatCardProps) {
  const [bgColor, textColor, lightBg] = colorClasses[color].split(' ');

  return (
    <div className={`bg-white rounded-xl shadow-sm border p-6 transition-all hover:shadow-md ${highlight ? 'ring-2 ring-red-200' : ''}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`w-12 h-12 ${lightBg} rounded-lg flex items-center justify-center`}>
          <Icon className={`h-6 w-6 ${textColor}`} />
        </div>
      </div>
    </div>
  );
}