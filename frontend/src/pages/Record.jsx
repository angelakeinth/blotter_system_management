import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiSearch, FiEye, FiPrinter } from 'react-icons/fi';
import './Records.css'; // Create a similar CSS file as AllCases.css

const Records = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  useEffect(() => {
    fetchRecords();
  }, [search, page]);

  const fetchRecords = async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        status: 'Closed' // Only fetch closed cases
      });
      if (search) params.append('search', search);

      const response = await axios.get(`/api/cases?${params}`);
      setRecords(response.data.cases);
      setTotal(response.data.total);
    } catch (error) {
      console.error('Error fetching records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Barangay Blotter Records</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { text-align: center; color: #1e3a8a; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background-color: #1e3a8a; color: white; }
            tr:nth-child(even) { background-color: #f2f2f2; }
            @media print {
              body { margin: 0; }
            }
          </style>
        </head>
        <body>
          <h1>Barangay Blotter Records</h1>
          <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
          <p><strong>Total Records:</strong> ${total}</p>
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
              ${records.map(record => `
                <tr>
                  <td>${record.id}</td>
                  <td>${record.case_number}</td>
                  <td>${record.complainant_name || 'N/A'}</td>
                  <td>${record.respondent_name || record.accused_name || 'N/A'}</td>
                  <td>${record.incident_date ? new Date(record.incident_date).toLocaleDateString() : 'N/A'}</td>
                  <td>${record.status}</td>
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

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="records-page">
      <div className="page-header">
        <h2>Records</h2>
        <div className="header-actions">
          <button onClick={handlePrint} className="btn-secondary" disabled={records.length === 0}>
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
      </div>

      {loading ? (
        <div className="loading">Loading records...</div>
      ) : records.length === 0 ? (
        <div className="no-data">No records found</div>
      ) : (
        <>
          <div className="records-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Case Number</th>
                  <th>Complainant</th>
                  <th>Respondent</th>
                  <th>Incident Date</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.id}</td>
                    <td>{record.case_number}</td>
                    <td>{record.complainant_name}</td>
                    <td>{record.respondent_name}</td>
                    <td>{new Date(record.incident_date).toLocaleDateString()}</td>
                    <td>{record.status}</td>
                    <td>
                      <Link
                        to={`/cases/${record.id}`}
                        className="btn-icon view"
                        title="View Case Details"
                      >
                        <FiEye />
                      </Link>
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

export default Records;
