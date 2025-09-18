import React from 'react';
import { Type, Hash, List, CheckSquare } from 'lucide-react';
import { CustomField } from '../../types';

interface CustomFieldInputProps {
  field: CustomField;
  value: any;
  onChange: (value: any) => void;
  className?: string;
  disabled?: boolean;
}

export function CustomFieldInput({ 
  field, 
  value, 
  onChange, 
  className = "",
  disabled = false 
}: CustomFieldInputProps) {
  const getFieldIcon = (type: string) => {
    switch (type) {
      case 'text': return <Type className="h-4 w-4" />;
      case 'number': return <Hash className="h-4 w-4" />;
      case 'select': return <List className="h-4 w-4" />;
      case 'checkbox': return <CheckSquare className="h-4 w-4" />;
      default: return <Type className="h-4 w-4" />;
    }
  };

  const renderInput = () => {
    switch (field.type) {
      case 'text':
        return (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
            }`}
            placeholder={`أدخل ${field.name}`}
            disabled={disabled}
            dir="rtl"
          />
        );

      case 'number':
        return (
          <input
            type="number"
            value={value || ''}
            onChange={(e) => onChange(Number(e.target.value) || 0)}
            className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
            }`}
            placeholder={`أدخل ${field.name}`}
            disabled={disabled}
            dir="ltr"
          />
        );

      case 'select':
        return (
          <select
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
            }`}
            disabled={disabled}
          >
            <option value="">اختر {field.name}</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case 'checkbox':
        return (
          <div className="flex items-center">
            <input
              type="checkbox"
              id={`custom-${field.id}`}
              checked={Boolean(value)}
              onChange={(e) => onChange(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              disabled={disabled}
            />
            <label htmlFor={`custom-${field.id}`} className="mr-2 text-sm text-gray-700">
              {field.name}
            </label>
          </div>
        );

      default:
        return (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
            }`}
            placeholder={`أدخل ${field.name}`}
            disabled={disabled}
            dir="rtl"
          />
        );
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <label className="block text-sm font-medium text-gray-700">
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <span>{field.name}</span>
          {field.required && <span className="text-red-500">*</span>}
        </div>
      </label>
      
      <div className="relative">
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <div className="text-gray-400">
            {getFieldIcon(field.type)}
          </div>
        </div>
        {renderInput()}
      </div>
    </div>
  );
}

interface CustomFieldsDisplayProps {
  fields: CustomField[];
  values: Record<string, any>;
  className?: string;
}

export function CustomFieldsDisplay({ 
  fields, 
  values, 
  className = "" 
}: CustomFieldsDisplayProps) {
  if (fields.length === 0) return null;

  return (
    <div className={`space-y-3 ${className}`}>
      <h4 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">
        الحقول المخصصة
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {fields.map((field) => {
          const value = values[field.id];
          if (!value && field.type !== 'checkbox') return null;

          return (
            <div key={field.id} className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center space-x-2 rtl:space-x-reverse mb-1">
                <div className="text-gray-500">
                  {field.type === 'text' && <Type className="h-3 w-3" />}
                  {field.type === 'number' && <Hash className="h-3 w-3" />}
                  {field.type === 'select' && <List className="h-3 w-3" />}
                  {field.type === 'checkbox' && <CheckSquare className="h-3 w-3" />}
                </div>
                <span className="text-xs font-medium text-gray-600">{field.name}</span>
              </div>
              <div className="text-sm text-gray-900">
                {field.type === 'checkbox' ? (
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    value ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {value ? 'نعم' : 'لا'}
                  </span>
                ) : (
                  <span>{value || '-'}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
