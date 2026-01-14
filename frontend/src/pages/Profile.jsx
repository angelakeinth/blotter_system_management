import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './Profile.css';

const Profile = () => {
  const { user, fetchProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: ''
  });

  const [profilePic, setProfilePic] = useState(null);
  const [previewPic, setPreviewPic] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Initialize form with user data
  useEffect(() => {
  if (user) {
    setProfileData({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || ''
    });

    setPreviewPic(
  user.profilePic
    ? `${import.meta.env.VITE_API_URL}${user.profilePic}`
    : null
);

  }
}, [user]);


  const handleProfileChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };
console.log('PROFILE PIC:', user?.profilePic);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please select a valid image (JPEG, PNG, GIF, WebP)');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    setProfilePic(file);
    setPreviewPic(URL.createObjectURL(file));
    setError(''); // Clear any previous errors
  };

  const removeProfilePic = () => {
    setProfilePic(null);
    setPreviewPic(null);
    // Clear file input
    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) fileInput.value = '';
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('firstName', profileData.firstName);
      formData.append('lastName', profileData.lastName);
      formData.append('email', profileData.email);
      
      // Only append profilePic if it's a new file
      if (profilePic instanceof File) {
        formData.append('profilePic', profilePic);
      } else if (profilePic === null && previewPic === null) {
        // Send a flag to remove profile picture
        formData.append('removeProfilePic', 'true');
      }

      setIsUploading(true);
      await axios.put('/api/auth/profile', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data'
        }
      });

      await fetchProfile();
      setMessage('Profile updated successfully!');
      
      // Reset profilePic state after successful upload
      setProfilePic(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Error updating profile');
      console.error('Profile update error:', err);
    } finally {
      setLoading(false);
      setIsUploading(false);
    }
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await axios.put('/api/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      setMessage('Password changed successfully');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Error changing password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-header">
        <h1>Profile Settings</h1>
        <p>Manage your account settings and profile information</p>
      </div>

      <div className="profile-tabs">
        <button
          className={activeTab === 'profile' ? 'active' : ''}
          onClick={() => setActiveTab('profile')}
        >
          <i className="icon-user"></i>
          Profile Information
        </button>
        <button
          className={activeTab === 'password' ? 'active' : ''}
          onClick={() => setActiveTab('password')}
        >
          <i className="icon-lock"></i>
          Change Password
        </button>
      </div>

      <div className="profile-content">
        {activeTab === 'profile' ? (
          <form onSubmit={handleProfileSubmit} className="profile-form">
            {message && <div className="success-message">{message}</div>}
            {error && <div className="error-message">{error}</div>}

            {/* Profile Picture Section */}
            <div className="form-group profile-pic-section">
              <label>Profile Picture</label>
              <div className="profile-pic-container">
                <div className="profile-pic-preview">
                  {previewPic ? (
                    <div className="image-wrapper">
                      <img 
                        src={previewPic} 
                        alt="Profile Preview" 
                        className="profile-pic"
                      />
                      <button 
                        type="button" 
                        className="remove-pic-btn"
                        onClick={removeProfilePic}
                        title="Remove profile picture"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <div className="profile-pic-placeholder">
                      <span className="placeholder-text">
                        {user?.firstName?.charAt(0) || 'U'}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="profile-pic-upload">
                  <label htmlFor="profile-pic-upload" className="upload-btn">
                    <input
                      type="file"
                      id="profile-pic-upload"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="file-input"
                    />
                    <span className="btn-icon">📷</span>
                    <span className="btn-text">
                      {profilePic ? 'Change Photo' : 'Upload Photo'}
                    </span>
                  </label>
                  <p className="upload-hint">
                    JPG, PNG, GIF (Max 5MB)
                  </p>
                </div>
              </div>
            </div>

            {/* User Information */}
            <div className="form-group">
              <label>Username</label>
              <input type="text" value={user?.username || ''} disabled />
              <small>Username cannot be changed</small>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>First Name *</label>
                <input
                  type="text"
                  name="firstName"
                  value={profileData.firstName}
                  onChange={handleProfileChange}
                  required
                />
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input
                  type="text"
                  name="lastName"
                  value={profileData.lastName}
                  onChange={handleProfileChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={profileData.email}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Role</label>
              <input type="text" value={user?.role || ''} disabled />
            </div>

            <button 
              type="submit" 
              className="btn-primary" 
              disabled={loading || isUploading}
            >
              {loading || isUploading ? (
                <>
                  <span className="spinner"></span>
                  {isUploading ? 'Uploading...' : 'Updating...'}
                </>
              ) : 'Update Profile'}
            </button>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="profile-form">
            {message && <div className="success-message">{message}</div>}
            {error && <div className="error-message">{error}</div>}

            <div className="form-group">
              <label>Current Password *</label>
              <input
                type="password"
                name="currentPassword"
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                required
                placeholder="Enter your current password"
              />
            </div>

            <div className="form-group">
              <label>New Password *</label>
              <input
                type="password"
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                required
                minLength={6}
                placeholder="At least 6 characters"
              />
            </div>

            <div className="form-group">
              <label>Confirm New Password *</label>
              <input
                type="password"
                name="confirmPassword"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                required
                minLength={6}
                placeholder="Confirm your new password"
              />
            </div>

            <div className="password-strength">
              <div className={`strength-meter ${passwordData.newPassword.length >= 6 ? 'strong' : 'weak'}`}>
                <div className="strength-bar"></div>
              </div>
              <span className="strength-text">
                {passwordData.newPassword.length >= 6 ? 'Strong password' : 'Weak password'}
              </span>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Changing...
                </>
              ) : 'Change Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Profile;