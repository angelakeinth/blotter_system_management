import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiSearch, FiPlus, FiTrash2, FiClock, FiFileText, FiCheckCircle, FiPrinter, FiEye } from 'react-icons/fi';
import './AllCases.css';

const AllCases = () => {
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [updatingStatus, setUpdatingStatus] = useState({});
  const limit = 10;

  useEffect(() => {
    fetchCases();
  }, [search, statusFilter, page]);

  const fetchCases = async () => {
  try {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    });
    if (search) params.append('search', search);
    if (statusFilter) params.append('status', statusFilter);

    const response = await axios.get(`/api/cases?${params}`);

    // FILTER OUT CLOSED CASES
    const openCases = response.data.cases.filter(c => c.status !== "Closed");
    setCases(openCases);

    // Update total for pagination
    setTotal(openCases.length);
  } catch (error) {
    console.error('Error fetching cases:', error);
  } finally {
    setLoading(false);
  }
};



  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this case?')) return;

    try {
      await axios.delete(`/api/cases/${id}`);
      fetchCases();
    } catch (error) {
      alert('Error deleting case');
    }
  };

  const fetchCaseDetails = async () => {
  try {
    const response = await axios.get(`/api/cases/${id}`);
    console.log('Fetched case data:', response.data);

    // Map backend field to frontend key
    const caseInfo = {
      ...response.data,
      initialHearingDate: response.data.date_initial_hearing || ''
    };

    setCaseData(caseInfo);

    // Fetch reliefs
    try {
      const reliefsResponse = await axios.get(`/api/cases/${id}/reliefs`);
      const reliefsData = Array.isArray(reliefsResponse.data) ? reliefsResponse.data : [];
      setReliefs(reliefsData);
    } catch (reliefError) {
      setReliefs([]);
    }
  } catch (error) {
    alert('Error fetching case details');
    navigate('/cases');
  } finally {
    setLoading(false);
  }
};

const handleStatusChange = async (caseId, newStatus) => {
  setUpdatingStatus(prev => ({ ...prev, [caseId]: true }));

  try {
    await axios.put(`/api/cases/${caseId}`, { status: newStatus });

    if (newStatus === "Closed") {
      // Remove the closed case from AllCases list immediately
      setCases(prevCases => prevCases.filter(c => c.id !== caseId));
      setTotal(prevTotal => prevTotal - 1);
    } else {
      // Update the case status locally for Pending/Open
      setCases(prevCases =>
        prevCases.map(c => (c.id === caseId ? { ...c, status: newStatus } : c))
      );
    }
  } catch (error) {
    alert('Error updating status');
    fetchCases(); // Refresh the list on error
  } finally {
    setUpdatingStatus(prev => ({ ...prev, [caseId]: false }));
  }
};



  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Barangay Blotter Cases Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #1e3a8a; text-align: center; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            th { background-color: #1e3a8a; color: white; }
            tr:nth-child(even) { background-color: #f2f2f2; }
            .status { padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
            .status.pending { background: #fef3c7; color: #92400e; }
            .status.open { background: #dbeafe; color: #1e40af; }
            .status.closed { background: #d1fae5; color: #065f46; }
            @media print {
              body { margin: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <h1>Barangay Blotter Cases Report</h1>
          <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
          <p><strong>Total Cases:</strong> ${total}</p>
          ${statusFilter ? `<p><strong>Filter:</strong> ${statusFilter}</p>` : ''}
          ${search ? `<p><strong>Search:</strong> ${search}</p>` : ''}
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Case Number</th>
                <th>Complainant</th>
                <th>Respondent</th>
                <th>Incident Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${cases.map(caseItem => `
                <tr>
                  <td>${caseItem.id}</td>
                  <td>${caseItem.case_number}</td>
                  <td>${caseItem.complainant_name || 'N/A'}</td>
                  <td>${caseItem.respondent_name || caseItem.accused_name || 'N/A'}</td>
                  <td>${caseItem.incident_date ? new Date(caseItem.incident_date).toLocaleDateString() : 'N/A'}</td>
                  <td><span class="status ${caseItem.status.toLowerCase()}">${caseItem.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending':
        return <FiClock className="status-icon pending" />;
      case 'Open':
        return <FiFileText className="status-icon open" />;
      case 'Closed':
        return <FiCheckCircle className="status-icon closed" />;
      default:
        return null;
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="all-cases">
     <div className="page-header">
  <h2>All Cases</h2>
  <div className="header-actions right">
    <Link to="/cases/new" className="btn-primary">
      <FiPlus /> New Case
    </Link>
    <button
      onClick={handlePrint}
      className="btn-secondary"
      disabled={cases.length === 0}
    >
      <FiPrinter /> Print
    </button>
  </div>
</div>

      <div className="filters">
        <div className="search-box">
          <FiSearch />
          <input
            type="text"
            placeholder="Search by case number, complainant, or respondent..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="status-filter"
        >
          <option value="">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Open">Open</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Loading cases...</div>
      ) : cases.length === 0 ? (
        <div className="no-data">No cases found</div>
      ) : (
        <>
          <div className="cases-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Case Number</th>
                  <th>Complainant</th>
                  <th>Respondent</th>
                  <th>Incident Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {cases.map((caseItem) => (
                  <tr key={caseItem.id}>
                    <td className="case-id">{caseItem.id}</td>
                    <td className="case-number">{caseItem.case_number}</td>
                    <td>{caseItem.complainant_name}</td>
                    <td>{caseItem.respondent_name}</td>
                    <td>{new Date(caseItem.incident_date).toLocaleDateString()}</td>
                    <td>
                      {(user?.role === 'Admin' || user?.role === 'Staff') ? (
                        <select
                          value={caseItem.status}
                          onChange={(e) => handleStatusChange(caseItem.id, e.target.value)}
                          className={`status-select ${caseItem.status.toLowerCase()}`}
                          disabled={updatingStatus[caseItem.id]}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Open">Open</option>
                          <option value="Closed">Closed</option>
                        </select>
                      ) : (
                        <span className={`case-status ${caseItem.status.toLowerCase()}`}>
                          {getStatusIcon(caseItem.status)}
                          {caseItem.status}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="actions">
                        <Link
                          to={`/cases/${caseItem.id}`}
                          className="btn-icon view"
                          title="View All Details"
                        >
                          <FiEye />
                        </Link>
                        
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AllCases;

