import React from 'react';

interface ZenieInputProps {
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  className?: string;
}

export function ZenieInput({ 
  placeholder, 
  value, 
  onChange, 
  type = 'text',
  className = ''
}: ZenieInputProps) {
  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      className={`w-full px-4 py-3 bg-[#F9F9F9] border border-gray-200 rounded-[16px] 
        focus:outline-none focus:ring-2 focus:ring-[#EDE7FF] focus:border-transparent
        placeholder-gray-400 text-gray-800 transition-all duration-200 ${className}`}
    />
  );
}

interface ZenieTextareaProps {
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
  className?: string;
}

export function ZenieTextarea({ 
  placeholder, 
  value, 
  onChange, 
  rows = 4,
  className = ''
}: ZenieTextareaProps) {
  return (
    <textarea
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      rows={rows}
      className={`w-full px-4 py-3 bg-[#F9F9F9] border border-gray-200 rounded-[16px] 
        focus:outline-none focus:ring-2 focus:ring-[#EDE7FF] focus:border-transparent
        placeholder-gray-400 text-gray-800 transition-all duration-200 resize-none ${className}`}
    />
  );
}
