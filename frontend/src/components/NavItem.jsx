import React from 'react';

const NavItem = ({ href, icon: Icon, children, isActive = false, isLogout = false }) => {
  const baseStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '1rem 1.5rem',
    margin: '0.3rem 1rem',
    borderRadius: '16px',
    textDecoration: 'none',
    fontSize: '1rem',
    fontWeight: '500',
    transition: 'all 0.3s ease',
    position: 'relative',
    overflow: 'hidden',
    cursor: 'pointer'
  };

  const activeStyle = isActive ? {
    background: 'linear-gradient(135deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.1) 100%)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255,255,255,0.3)',
    color: 'white',
    boxShadow: '0 8px 25px rgba(255,255,255,0.1), inset 0 1px 0 rgba(255,255,255,0.4)'
  } : {
    color: 'rgba(255,255,255,0.8)',
    border: '1px solid transparent'
  };

  const logoutStyle = isLogout ? {
    color: '#ff6b6b',
    marginTop: '1rem'
  } : {};

  const handleMouseEnter = (e) => {
    if (!isActive) {
      e.target.style.background = 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)';
      e.target.style.backdropFilter = 'blur(15px)';
      e.target.style.border = '1px solid rgba(255,255,255,0.2)';
      e.target.style.transform = 'translateX(8px)';
      e.target.style.color = 'white';
      e.target.style.boxShadow = '0 5px 15px rgba(255,255,255,0.05)';
    }
  };

  const handleMouseLeave = (e) => {
    if (!isActive) {
      e.target.style.background = 'transparent';
      e.target.style.backdropFilter = 'none';
      e.target.style.border = '1px solid transparent';
      e.target.style.transform = 'translateX(0px)';
      e.target.style.color = 'rgba(255,255,255,0.8)';
      e.target.style.boxShadow = 'none';
    }
  };

  return (
    <a 
      href={href}
      style={{
        ...baseStyle,
        ...activeStyle,
        ...logoutStyle
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {Icon && <Icon size={20} />}
      <span>{children}</span>
      
      {isActive && (
        <div style={{
          position: 'absolute',
          left: '0',
          top: '50%',
          transform: 'translateY(-50%)',
          width: '4px',
          height: '24px',
          background: 'linear-gradient(135deg, #ffffff 0%, #f0f8ff 100%)',
          borderRadius: '0 4px 4px 0',
          boxShadow: '0 0 10px rgba(255,255,255,0.4)'
        }}></div>
      )}
    </a>
  );
};

export default NavItem;