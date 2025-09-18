import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X, Type, Hash, List, CheckSquare } from 'lucide-react';
import { CustomField } from '../../types';

interface CustomFieldsManagerProps {
  customFields: CustomField[];
  onFieldsChange: (fields: CustomField[]) => void;
  className?: string;
}

export function CustomFieldsManager({ 
  customFields, 
  onFieldsChange, 
  className = "" 
}: CustomFieldsManagerProps) {
  const [fields, setFields] = useState<CustomField[]>(customFields);
  const [editingField, setEditingField] = useState<CustomField | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newField, setNewField] = useState<Partial<CustomField>>({
    name: '',
    type: 'text',
    required: false,
    options: []
  });

  useEffect(() => {
    setFields(customFields);
  }, [customFields]);

  const handleAddField = () => {
    if (!newField.name?.trim()) return;

    const field: CustomField = {
      id: Date.now().toString(),
      name: newField.name.trim(),
      type: newField.type || 'text',
      required: newField.required || false,
      options: newField.type === 'select' ? (newField.options || []) : undefined
    };

    const updatedFields = [...fields, field];
    setFields(updatedFields);
    onFieldsChange(updatedFields);
    setNewField({ name: '', type: 'text', required: false, options: [] });
    setShowAddForm(false);
  };

  const handleEditField = (field: CustomField) => {
    setEditingField(field);
    setNewField({
      name: field.name,
      type: field.type,
      required: field.required,
      options: field.options || []
    });
    setShowAddForm(true);
  };

  const handleUpdateField = () => {
    if (!editingField || !newField.name?.trim()) return;

    const updatedField: CustomField = {
      ...editingField,
      name: newField.name.trim(),
      type: newField.type || 'text',
      required: newField.required || false,
      options: newField.type === 'select' ? (newField.options || []) : undefined
    };

    const updatedFields = fields.map(f => f.id === editingField.id ? updatedField : f);
    setFields(updatedFields);
    onFieldsChange(updatedFields);
    setEditingField(null);
    setNewField({ name: '', type: 'text', required: false, options: [] });
    setShowAddForm(false);
  };

  const handleDeleteField = (fieldId: string) => {
    const updatedFields = fields.filter(f => f.id !== fieldId);
    setFields(updatedFields);
    onFieldsChange(updatedFields);
  };

  const handleAddOption = () => {
    if (!newField.options) {
      setNewField({ ...newField, options: [''] });
    } else {
      setNewField({ ...newField, options: [...newField.options, ''] });
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    if (!newField.options) return;
    const updatedOptions = [...newField.options];
    updatedOptions[index] = value;
    setNewField({ ...newField, options: updatedOptions });
  };

  const handleRemoveOption = (index: number) => {
    if (!newField.options) return;
    const updatedOptions = newField.options.filter((_, i) => i !== index);
    setNewField({ ...newField, options: updatedOptions });
  };

  const getFieldIcon = (type: string) => {
    switch (type) {
      case 'text': return <Type className="h-4 w-4" />;
      case 'number': return <Hash className="h-4 w-4" />;
      case 'select': return <List className="h-4 w-4" />;
      case 'checkbox': return <CheckSquare className="h-4 w-4" />;
      default: return <Type className="h-4 w-4" />;
    }
  };

  const getFieldTypeLabel = (type: string) => {
    switch (type) {
      case 'text': return 'نص';
      case 'number': return 'رقم';
      case 'select': return 'قائمة منسدلة';
      case 'checkbox': return 'مربع اختيار';
      default: return 'نص';
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">الحقول المخصصة</h3>
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4 ml-2" />
          إضافة حقل
        </button>
      </div>

      {/* Fields List */}
      <div className="space-y-2">
        {fields.map((field) => (
          <div key={field.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="text-gray-600">
                {getFieldIcon(field.type)}
              </div>
              <div>
                <div className="font-medium text-gray-900">{field.name}</div>
                <div className="text-sm text-gray-500">
                  {getFieldTypeLabel(field.type)}
                  {field.required && <span className="text-red-500 mr-1">*</span>}
                </div>
                {field.type === 'select' && field.options && (
                  <div className="text-xs text-gray-400 mt-1">
                    {field.options.length} خيار
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <button
                type="button"
                onClick={() => handleEditField(field)}
                className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
              >
                <Edit className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteField(field.id)}
                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        {fields.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Type className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p>لا توجد حقول مخصصة</p>
            <p className="text-sm">اضغط على "إضافة حقل" لإنشاء حقل مخصص جديد</p>
          </div>
        )}
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-gray-900">
              {editingField ? 'تعديل الحقل' : 'إضافة حقل جديد'}
            </h4>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setEditingField(null);
                setNewField({ name: '', type: 'text', required: false, options: [] });
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                اسم الحقل *
              </label>
              <input
                type="text"
                value={newField.name || ''}
                onChange={(e) => setNewField({ ...newField, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="أدخل اسم الحقل"
                dir="rtl"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                نوع الحقل *
              </label>
              <select
                value={newField.type || 'text'}
                onChange={(e) => setNewField({ 
                  ...newField, 
                  type: e.target.value as any,
                  options: e.target.value === 'select' ? (newField.options || []) : undefined
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="text">نص</option>
                <option value="number">رقم</option>
                <option value="select">قائمة منسدلة</option>
                <option value="checkbox">مربع اختيار</option>
              </select>
            </div>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="required"
              checked={newField.required || false}
              onChange={(e) => setNewField({ ...newField, required: e.target.checked })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="required" className="mr-2 text-sm text-gray-700">
              حقل مطلوب
            </label>
          </div>

          {/* Options for select fields */}
          {newField.type === 'select' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                الخيارات
              </label>
              <div className="space-y-2">
                {(newField.options || []).map((option, index) => (
                  <div key={index} className="flex items-center space-x-2 rtl:space-x-reverse">
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder={`خيار ${index + 1}`}
                      dir="rtl"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(index)}
                      className="p-2 text-red-400 hover:text-red-600 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="flex items-center px-3 py-2 text-blue-600 border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  <Plus className="h-4 w-4 ml-2" />
                  إضافة خيار
                </button>
              </div>
            </div>
          )}

          <div className="flex space-x-3 rtl:space-x-reverse pt-4">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setEditingField(null);
                setNewField({ name: '', type: 'text', required: false, options: [] });
              }}
              className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={editingField ? handleUpdateField : handleAddField}
              disabled={!newField.name?.trim()}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              <Save className="h-4 w-4 ml-2" />
              {editingField ? 'تحديث' : 'إضافة'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
