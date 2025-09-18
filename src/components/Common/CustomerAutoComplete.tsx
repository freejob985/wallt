import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, User, Phone, ChevronDown, X } from 'lucide-react';
import { ref, get, query, orderByChild, startAt, endAt, limitToFirst } from 'firebase/database';
import { database } from '../../lib/firebase';

interface Customer {
  id: string;
  name: string;
  mobile: string;
  username?: string;
}

interface CustomerAutoCompleteProps {
  value: string;
  onChange: (value: string) => void;
  onCustomerSelect: (customer: Customer | null) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function CustomerAutoComplete({
  value,
  onChange,
  onCustomerSelect,
  placeholder = "البحث عن العميل...",
  className = "",
  disabled = false
}: CustomerAutoCompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  // Load customers from database
  const loadCustomers = useCallback(async (searchQuery: string = '') => {
    if (searchQuery.length < 2) {
      setFilteredCustomers([]);
      return;
    }

    try {
      setLoading(true);
      
      // Search in users collection
      const usersRef = ref(database, 'users');
      const searchQueryLower = searchQuery.toLowerCase();
      
      const usersSnapshot = await get(usersRef);
      if (usersSnapshot.exists()) {
        const usersData = usersSnapshot.val();
        const usersList = Object.keys(usersData).map(key => ({
          ...usersData[key],
          id: key
        }));

        // Filter users based on search query
        const matchingUsers = usersList
          .filter(user => 
            user.isActive && 
            !user.isBlocked && 
            (user.username?.toLowerCase().includes(searchQueryLower) ||
             user.mobile.includes(searchQuery))
          )
          .map(user => ({
            id: user.id,
            name: user.username,
            mobile: user.mobile,
            username: user.username
          }))
          .slice(0, 10); // Limit to 10 results

        setFilteredCustomers(matchingUsers);
      }
    } catch (error) {
      console.error('Error loading customers:', error);
      setFilteredCustomers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle search input changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setSearchTerm(newValue);
    onChange(newValue);
    setSelectedIndex(-1);

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for search
    searchTimeoutRef.current = setTimeout(() => {
      if (newValue.length >= 2) {
        loadCustomers(newValue);
        setIsOpen(true);
      } else {
        setFilteredCustomers([]);
        setIsOpen(false);
      }
    }, 300); // 300ms delay
  };

  // Handle customer selection
  const handleCustomerSelect = (customer: Customer) => {
    setSearchTerm(customer.name);
    onChange(customer.name);
    onCustomerSelect(customer);
    setIsOpen(false);
    setSelectedIndex(-1);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || filteredCustomers.length === 0) {
      if (e.key === 'ArrowDown' && filteredCustomers.length > 0) {
        setIsOpen(true);
        setSelectedIndex(0);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < filteredCustomers.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : filteredCustomers.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < filteredCustomers.length) {
          handleCustomerSelect(filteredCustomers[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  // Handle input focus
  const handleFocus = () => {
    if (searchTerm.length >= 2 && filteredCustomers.length > 0) {
      setIsOpen(true);
    }
  };

  // Handle input blur
  const handleBlur = (e: React.FocusEvent) => {
    // Delay to allow click on dropdown items
    setTimeout(() => {
      if (!dropdownRef.current?.contains(document.activeElement)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    }, 150);
  };

  // Clear selection
  const handleClear = () => {
    setSearchTerm('');
    onChange('');
    onCustomerSelect(null);
    setIsOpen(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleSearchChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          className={`w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
          }`}
          dir="rtl"
        />
        {searchTerm && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-600"
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="px-4 py-3 text-center text-gray-500">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mx-auto"></div>
              <span className="mr-2">جاري البحث...</span>
            </div>
          ) : filteredCustomers.length > 0 ? (
            <div className="py-1">
              {filteredCustomers.map((customer, index) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => handleCustomerSelect(customer)}
                  className={`w-full px-4 py-3 text-right hover:bg-gray-50 focus:bg-gray-50 focus:outline-none ${
                    index === selectedIndex ? 'bg-blue-50 border-r-4 border-blue-500' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {customer.name}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center">
                        <Phone className="h-3 w-3 ml-1" />
                        {customer.mobile}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : searchTerm.length >= 2 ? (
            <div className="px-4 py-3 text-center text-gray-500">
              <User className="h-8 w-8 text-gray-300 mx-auto mb-2" />
              <p>لم يتم العثور على عملاء</p>
              <p className="text-xs text-gray-400 mt-1">
                جرب البحث بالاسم أو رقم الهاتف
              </p>
            </div>
          ) : (
            <div className="px-4 py-3 text-center text-gray-500">
              <Search className="h-8 w-8 text-gray-300 mx-auto mb-2" />
              <p>ابدأ الكتابة للبحث عن العميل</p>
              <p className="text-xs text-gray-400 mt-1">
                اكتب على الأقل حرفين للبحث
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
