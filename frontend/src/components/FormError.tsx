import React from 'react'

interface FormErrorProps {
  message: string
  className?: string
}

const FormError: React.FC<FormErrorProps> = ({ message, className = '' }) => {
  if (!message) return null

  return (
    <div className={`form-error-message ${className}`}>
      <div className="form-error-icon">❌</div>
      <span>{message}</span>
    </div>
  )
}

export default FormError
