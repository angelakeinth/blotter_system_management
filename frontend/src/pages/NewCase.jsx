import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './CaseForm.css';

const NewCase = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    complainantName: '',
    complainantAddress: '',
    complainantContact: '',
    respondentName: '',
    respondentAddress: '',
    respondentContact: '',
    dateFiled: '',
    complaintLocation: '',
    complaintDescription: '',
    natureOfCase: '',
    requestedRelief: '',
    initialHearingDate: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        complainantName: formData.complainantName || null,
        complainantAddress: formData.complainantAddress || null,
        complainantContact: formData.complainantContact || null,
        respondentName: formData.respondentName || null,
        respondentAddress: formData.respondentAddress || null,
        respondentContact: formData.respondentContact || null,
        incidentDate: formData.dateFiled || null,                // backend expects incidentDate
        incidentLocation: formData.complaintLocation || null,
        incidentDescription: formData.complaintDescription || null,
        natureOfCase: formData.natureOfCase || null,
        dateInitialHearing: formData.initialHearingDate || null, // separate
        relief: formData.requestedRelief || null,               // separate
      };

      // 1️⃣ Create case
      const caseRes = await axios.post('/api/cases', payload);
      const caseId = caseRes.data.id || caseRes.data.insertId;

      // 2️⃣ Save requested relief if provided (only actual reliefs)
      if (formData.requestedRelief && formData.requestedRelief.trim() !== '') {
        await axios.post(`/api/cases/${caseId}/reliefs`, {
          description: formData.requestedRelief,
        });
      }

      alert('Case successfully submitted!');
      navigate('/cases');
    } catch (error) {
      console.error('Create case error:', error);
      alert(error.response?.data?.message || 'Error creating case');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="case-form-container">
      <form onSubmit={handleSubmit} className="case-form">
        {/* Complainant Info */}
        <div className="form-section">
          <h2>Complainant Information</h2>
          <div className="form-grid">
            <div className="form-group">
              <label>Complainant Name *</label>
              <input
                type="text"
                name="complainantName"
                value={formData.complainantName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Contact Number</label>
              <input
                type="text"
                name="complainantContact"
                value={formData.complainantContact}
                onChange={handleChange}
              />
            </div>
            <div className="form-group full-width">
              <label>Address *</label>
              <textarea
                name="complainantAddress"
                value={formData.complainantAddress}
                onChange={handleChange}
                rows="2"
                required
              />
            </div>
          </div>
        </div>

        {/* Respondent Info */}
        <div className="form-section">
          <h2>Respondent Information</h2>
          <div className="form-grid">
            <div className="form-group">
              <label>Respondent Name *</label>
              <input
                type="text"
                name="respondentName"
                value={formData.respondentName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Contact Number</label>
              <input
                type="text"
                name="respondentContact"
                value={formData.respondentContact}
                onChange={handleChange}
              />
            </div>
            <div className="form-group full-width">
              <label>Address *</label>
              <textarea
                name="respondentAddress"
                value={formData.respondentAddress}
                onChange={handleChange}
                rows="2"
                required
              />
            </div>
          </div>
        </div>

        {/* Complaint Details */}
        <div className="form-section">
          <h2>Complaint Details</h2>
          <div className="form-grid">
            <div className="form-group">
              <label>Date Filed *</label>
              <input
                type="date"
                name="dateFiled"
                value={formData.dateFiled}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group full-width">
              <label>Complaint Location *</label>
              <input
                type="text"
                name="complaintLocation"
                value={formData.complaintLocation}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group full-width">
              <label>Complaint Description *</label>
              <textarea
                name="complaintDescription"
                value={formData.complaintDescription}
                onChange={handleChange}
                rows="5"
                required
              />
            </div>
            <div className="form-group full-width">
              <label>Nature of Case</label>
              <textarea
                name="natureOfCase"
                value={formData.natureOfCase}
                onChange={handleChange}
                rows="3"
              />
            </div>
            <div className="form-group full-width">
              <label>Requested Relief</label>
              <textarea
                name="requestedRelief"
                value={formData.requestedRelief}
                onChange={handleChange}
                rows="3"
              />
            </div>
            <div className="form-group full-width">
              <label>Date of Initial Hearing</label>
              <input
                type="date"
                name="initialHearingDate"
                value={formData.initialHearingDate}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            onClick={() => navigate('/cases')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Case'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewCase;
