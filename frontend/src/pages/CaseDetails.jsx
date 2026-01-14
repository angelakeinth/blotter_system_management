import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { FiArrowLeft, FiPrinter } from 'react-icons/fi';
import './CaseDetails.css';

const CaseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState(null);
  const [reliefs, setReliefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [evidences, setEvidences] = useState([]);
  const [file, setFile] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchCaseDetails();
    fetchEvidences();
  }, [id]);

  // Debug: Log when reliefs state changes
  useEffect(() => {
    console.log('Reliefs state updated:', reliefs);
    if (reliefs.length > 0) {
      reliefs.forEach((relief, index) => {
        console.log(`Relief ${index}:`, relief);
        console.log(`Relief ${index} keys:`, Object.keys(relief));
      });
    }
  }, [reliefs]);

 const fetchCaseDetails = async () => {
  try {
    const response = await axios.get(`/api/cases/${id}`);
    console.log('Fetched case data:', response.data);

    // Map backend snake_case to frontend camelCase
    setCaseData({
      ...response.data,
      initialHearingDate: response.data.date_initial_hearing || null,
    });

    // Fetch reliefs separately
    try {
      const reliefsResponse = await axios.get(`/api/cases/${id}/reliefs`);
      const reliefsData = Array.isArray(reliefsResponse.data) ? reliefsResponse.data : [];
      setReliefs(reliefsData);
    } catch (reliefError) {
      console.log('No reliefs found or error fetching:', reliefError.message);
      setReliefs([]);
    }
  } catch (error) {
    alert('Error fetching case details');
    navigate('/cases');
  } finally {
    setLoading(false);
  }
};


  const fetchEvidences = async () => {
    try {
      const res = await axios.get(`/api/cases/${id}/evidences`);
      setEvidences(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.log('No evidences found', err);
    }
  };

  const handleEvidenceUpload = async () => {
    if (!file) return alert('Select a file first');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('remarks', remarks);

      await axios.post(`/api/cases/${caseData.id}/evidences`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      alert('Evidence uploaded successfully');
      setFile(null);
      setRemarks('');
      fetchEvidences(); // refetch all evidences
    } catch (err) {
      console.error(err);
      alert('Failed to upload evidence');
    } finally {
      setUploading(false);
    }
  };

  const canUploadEvidence = () => {
    if (!caseData) return false;
    const firstHearingDate = caseData.date_initial_hearing
      ? new Date(caseData.date_initial_hearing)
      : null;
    const now = new Date();
    // Allow upload only after first hearing and before case is finalized
    return firstHearingDate && now >= firstHearingDate && caseData.status !== 'Finalized';
  };

  const handlePrint = async () => {
    if (!caseData) return;

    let reliefsToPrint = reliefs;
    if (!reliefsToPrint || reliefsToPrint.length === 0) {
      try {
        const reliefsResponse = await axios.get(`/api/cases/${id}/reliefs`);
        reliefsToPrint = Array.isArray(reliefsResponse.data) ? reliefsResponse.data : [];
        console.log('Fetched reliefs for print:', reliefsToPrint);
      } catch (error) {
        console.log('Error fetching reliefs for print:', error);
        reliefsToPrint = [];
      }
    }

    const printWindow = window.open('', '_blank', 'width=1000,height=800');
    printWindow.document.write(`
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Lupong Tagapamayapa Complaint Form</title>
<style>
body { font-family: Arial, Helvetica, sans-serif; margin: 40px; color: #000; }
.page { width: 210mm; margin: auto; }
.logos { display: flex; justify-content: space-between; align-items: center; }
.logos img { width: 90px; }
.header-text { text-align: center; }
.header-text h1 { font-size: 18px; margin: 4px 0; }
.header-text h2 { font-size: 16px; margin: 4px 0; }
.address { font-size: 12px; }
.title { text-align: center; font-weight: bold; margin: 20px 0; }
.content { display: flex; }
.left-column { width: 35%; font-size: 13px; }
.right-column { width: 65%; padding-left: 20px; font-size: 13px; }
.red { color: red; }
.section-title { font-weight: bold; margin-top: 15px; }
.line { border-bottom: 1px solid #000; height: 18px; margin-bottom: 10px; }
.center { text-align: center; }
.against { text-align: center; margin: 10px 0; font-weight: bold; }
.date-section { margin-top: 40px; font-size: 13px; }
.inline-line { display: inline-block; border-bottom: 1px solid #000; min-width: 120px; height: 18px; vertical-align: bottom; margin: 0 5px; }
.long-inline { min-width: 200px; }
.signature-line { margin-top: 40px; border-top: 1px solid #000; width: 250px; text-align: center; padding-top: 5px; }
</style>
</head>
<body onload="window.print()">
<div class="page">
  <div class="logos">
    <img src="/logos/left-logo.jpg">
    <div class="header-text">
      <h1>REPUBLIC OF THE PHILIPPINES</h1>
      <h2>CITY OF MAKATI</h2>
      <h1>BARANGAY TEJEROS</h1>
      <div class="address">
        2903 H. Santos St., Makati City<br>
        Tel No. 890-9636 * 804-13-03
      </div>
    </div>
    <img src="/logos/right-logo.png">
  </div>
  <div class="title">OFFICE THE LUPONG TAGAPAMAYAPA</div>
  <div class="content">
    <div class="left-column">
      <strong>WILFREDO S. LEONARDO</strong><br>
      <span class="red">Punong Barangay</span><br>
      Peace and Order<br>
      <span class="red">Chairman</span>
      <div class="section-title">BRGY. COUNCIL MEMBERS:</div>
      <strong>KAG. ROBERTO M. CERVANTES</strong><br>
      Livelihood and Social Service<br>
      <span class="red">Chairman</span><br><br>
      <strong>KAG. TERESITA H. BRILLANTE</strong><br>
      Budget & Finance / Ways & Means<br>
      <span class="red">Chairman</span><br><br>
      <strong>KAG. CARLITO S. AÑASCO</strong><br>
      Cleanliness & Beautification<br>
      <span class="red">Chairman</span><br><br>
      <strong>KAG. VALERIANO S. JAVIER</strong><br>
      Public Works & Infrastructure<br>
      <span class="red">Chairman</span><br><br>
      <strong>KAG. JOHN DAVID I. GACES</strong><br>
      Rescue and Disaster<br>
      <span class="red">Chairman</span><br><br>
      <strong>KAG. LENNIE H. COSING</strong><br><br>
      <strong>KAG. JOCELYN R. LEONARDO</strong><br>
      Health and Sanitation<br>
      <span class="red">Chairwoman</span><br><br>
      <strong>RAPHAEL S. LOPEZ</strong><br>
      <span class="red">SK Chairman</span><br><br>
      <strong>ROSALIE S. IRENEO</strong><br>
      <span class="red">Barangay Secretary</span><br><br>
      <strong>CRISTINA S. LOPEZ</strong><br>
      <span class="red">Barangay Treasurer</span>
    </div>
    <div class="right-column">
      <strong>Barangay Case No.</strong>
      <div class="line">${caseData.case_number || ''}</div>
      <div class="left"><strong>For:</strong></div> <div class="line"></div>
      <div class="left"><strong>Complainant</strong></div>
      <div class="line">${caseData.complainant_name || ''}</div>
      <div class="against">- against -</div>
      <div class="left"><strong>Respondent/s</strong></div>
      <div class="line">${caseData.respondent_name || caseData.accused_name || ''}</div>
      <br>
      <div class="center"><strong>COMPLAINT</strong></div>
      <p>I/WE hereby complain against above named respondent/s for violating
my/our rights and interests in the following manner.</p>
      <div class="line">${caseData.incident_description || ''}</div>
      <p>THEREFORE, I/WE pray that the following relief/s be granted to me/us in accordance with law and/or equity:</p>
      ${
  reliefsToPrint && reliefsToPrint.length > 0
    ? reliefsToPrint.map(r => `<div class="line">${r.description || ''}</div>`).join('')
    : caseData.relief
      ? `<div class="line">${caseData.relief}</div>`
      : '<div class="line"></div><div class="line"></div><div class="line"></div>'
}
      <div class="date-section">
        <p>Made this <span class="inline-line"></span> day of <span class="inline-line long-inline"></span>, 2026</p>
        <div class="signature-line">Complaint / Signature</div>
        <br><br>
        <p>Received and filed this <span class="inline-line"></span> day of <span class="inline-line long-inline"></span>, 2026</p>
      </div>
    </div>
  </div>
</div>
</body>
</html>
`);

    printWindow.document.close();
  };

  if (loading) return <div className="loading">Loading case details...</div>;
  if (!caseData) return <div className="no-data">Case not found</div>;

  return (
    <div className="case-details-page">
      <div className="case-details-header">
        <div className="header-left">
          <Link to="/cases" className="back-btn"><FiArrowLeft /> Back to Cases</Link>
        </div>
        <div className="header-right">
          <button onClick={handlePrint} className="btn-primary"><FiPrinter /> Print</button>
        </div>
      </div>

      <div className="case-details-content">

        {/* Case Information */}
        <div className="case-info-card">
          <h2>Case Information</h2>
          <div className="info-grid">
            <div className="info-item"><label>Case ID</label><p>{caseData?.id || 'N/A'}</p></div>
            <div className="info-item"><label>Case Number</label><p className="case-number">{caseData?.case_number || 'N/A'}</p></div>
            <div className="info-item"><label>Status</label><span className={`case-status ${caseData?.status?.toLowerCase() || ''}`}>{caseData?.status || 'N/A'}</span></div>
            <div className="info-item"><label>Date Created</label><p>{caseData?.created_at ? new Date(caseData.created_at).toLocaleString() : 'N/A'}</p></div>
          </div>
        </div>

        {/* Complainant Information */}
        <div className="case-info-card">
          <h2>Complainant Information</h2>
          <div className="info-grid">
            <div className="info-item"><label>Name</label><p>{caseData?.complainant_name || 'N/A'}</p></div>
            <div className="info-item"><label>Contact Number</label><p>{caseData?.complainant_contact || 'N/A'}</p></div>
            <div className="info-item full-width"><label>Address</label><p>{caseData?.complainant_address || 'N/A'}</p></div>
          </div>
        </div>

        {/* Respondent Information */}
        <div className="case-info-card">
          <h2>Respondent Information</h2>
          <div className="info-grid">
            <div className="info-item"><label>Name</label><p>{caseData?.respondent_name || caseData?.accused_name || 'N/A'}</p></div>
            <div className="info-item"><label>Contact Number</label><p>{caseData?.respondent_contact || caseData?.accused_contact || 'N/A'}</p></div>
            <div className="info-item full-width"><label>Address</label><p>{caseData?.respondent_address || caseData?.accused_address || 'N/A'}</p></div>
          </div>
        </div>

        {/* Incident Details */}
        <div className="case-info-card">
          <h2>Incident Details</h2>
          <div className="info-grid">
            <div className="info-item"><label>Incident Date</label><p>{caseData?.incident_date ? new Date(caseData.incident_date).toLocaleDateString() : 'N/A'}</p></div>
            <div className="info-item full-width"><label>Location</label><p>{caseData?.incident_location || 'N/A'}</p></div>
            <div className="info-item full-width"><label>Description</label><p className="description-text">{caseData?.incident_description || 'N/A'}</p></div>
          </div>
        </div>

        {/* Nature of Case */}
        <div className="case-info-card">
          <h2>Nature of Case</h2>
          <div className="info-grid"><div className="info-item full-width"><p>{caseData.nature_of_case || 'N/A'}</p></div></div>
        </div>

        {/* Relief Requested */}
        <div className="case-info-card">
          <h2>Relief Requested</h2>
          <div className="info-grid">
            <div className="info-item full-width">
              {reliefs && reliefs.length > 0 ? (
                reliefs.map((r, index) => (
                  <div key={r.id || index} style={{marginBottom:'10px', padding:'10px', backgroundColor:'#f5f5f5', borderRadius:'4px'}}>
                    <p className="description-text">{r.description}</p>
                  </div>
                ))
              ) : (
                <p>No relief requested</p>
              )}
            </div>
          </div>
        </div>

       <div className="case-info-card">
  <h2>Date of Initial Hearing</h2>
  <div className="info-grid">
    <div className="info-item full-width">
      <p>
        {caseData.initialHearingDate
          ? new Date(caseData.initialHearingDate).toLocaleDateString()
          : 'N/A'}
      </p>
    </div>
  </div>
</div>



        {/* Evidence Submitted */}
        <div className="case-info-card">
          <h2>Evidence Submitted for Hearing</h2>
          {canUploadEvidence() ? (
            <div className="evidence-upload">
              <input type="file" accept=".jpg,.jpeg,.png,.pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} />
              <textarea placeholder="Remarks (where / when this was taken)" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              <button onClick={handleEvidenceUpload} disabled={uploading} className="btn-primary">
                {uploading ? 'Uploading...' : 'Submit Evidence'}
              </button>
            </div>
          ) : (
            <p className="muted-text">Evidence upload is only allowed after the first hearing and before the case is finalized.</p>
          )}
          <div className="evidence-list">
            {evidences.length > 0 ? (
              evidences.map(ev => (
                <div key={ev.id} className="evidence-item">
                  {ev.file_type === 'photo' ? (
                    <img src={ev.file_url} alt="Evidence" className="evidence-photo" />
                  ) : (
                    <a href={ev.file_url} target="_blank" rel="noreferrer">📄 {ev.file_name}</a>
                  )}
                  <p>{ev.remarks}</p>
                  <small>Submitted on {new Date(ev.uploaded_at).toLocaleString()}</small>
                </div>
              ))
            ) : (<p>No evidence uploaded yet.</p>)}
          </div>
        </div>

      </div>
    </div>
  );
};

export default CaseDetails;
