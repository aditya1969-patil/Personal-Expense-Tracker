import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useDeferredValue,
} from "react";
import {
  Container,
  Table,
  Pagination,
  Alert,
  Button,
  ButtonGroup,
  Dropdown,
  Form,
  Modal,
  Row,
  Col,
  Spinner,
} from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import apiService from "../services/api.js";
import AddIncome from "./AddIncome.jsx";
import AddExpence from "./AddExpence.jsx";
import styles from "./TrancactionHistory.module.css";

const ITEMS_PER_PAGE = 5;

const COLUMN_DEFINITIONS = Object.freeze([
  {
    key: "date",
    label: "Date",
    renderHeader: () => "Date",
    renderCell: (t) => new Date(t.transactionDate).toLocaleDateString(),
    sortableField: "transactionDate",
  },
  {
    key: "description",
    label: "Description",
    renderHeader: () => "Description",
    renderCell: (t) => t.description || "-",
  },
  {
    key: "category",
    label: "Category",
    renderHeader: () => "Category",
    renderCell: (t) => t.category || "-",
  },
  {
    key: "type",
    label: "Type",
    renderHeader: () => "Type",
    renderCell: (t) => (
      <span className={`badge ${t.type === "income" ? "bg-success" : "bg-danger"}`}>
        {t.type}
      </span>
    ),
    sortableField: "type",
  },
  {
    key: "amount",
    label: "Amount",
    renderHeader: () => "Amount",
    renderCell: (t) => (
      <div
        className={`text-end ${
          t.type === "income" ? "text-success" : "text-danger"
        } fw-bold`}
      >
        {t.type === "income" ? "+" : "-"}₹{Number(t.amount).toLocaleString()}
      </div>
    ),
    sortableField: "amount",
  },
  {
    key: "actions",
    label: "Edit",
    renderHeader: () => "Edit",
    renderCell: (t, onEditClick) => (
      <Button size="sm" variant="primary" onClick={() => onEditClick(t)}>
        Edit
      </Button>
    ),
  },
]);

const TransactionHistory = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("transactionDate");
  const [sortOrder, setSortOrder] = useState("desc");
  const [filterType, setFilterType] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [visibleColumns, setVisibleColumns] = useState({
    date: true,
    description: true,
    category: true,
    type: true,
    amount: true,
    actions: true,
  });
  const [editData, setEditData] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const navigate = useNavigate();

  const fetchTransactions = useCallback(async () => {
    const controller = new AbortController();
    try {
      setLoading(true);
      setError("");
      const [incomesRes, expensesRes] = await Promise.all([
        apiService.getIncomes({ signal: controller.signal }),
        apiService.getExpenses({ signal: controller.signal }),
      ]);
      setTransactions([...incomesRes.data, ...expensesRes.data]);
    } catch (err) {
      if (err.name !== "AbortError") setError("Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchTransactions();
    return () => controller.abort();
  }, [fetchTransactions]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    const controller = new AbortController();
    fetchTransactions();
    return () => controller.abort();
  }, [navigate, fetchTransactions]);

  const handleIncomeAdded = useCallback(async () => {
    await fetchTransactions();
    setCurrentPage(1);
  }, [fetchTransactions]);

  const handleExpenseAdded = useCallback(async () => {
    await fetchTransactions();
    setCurrentPage(1);
  }, [fetchTransactions]);

  const toggleSort = useCallback(
    (field) => {
      setSortBy(field);
      setSortOrder((prev) =>
        sortBy === field ? (prev === "asc" ? "desc" : "asc") : "desc"
      );
    },
    [sortBy]
  );

  const toggleColumn = useCallback((colKey) => {
    setVisibleColumns((prev) => ({ ...prev, [colKey]: !prev[colKey] }));
  }, []);

  const onEditClick = useCallback((transaction) => {
    setEditData({ ...transaction });
    setShowEditModal(true);
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!editData) return;
    setSaving(true);
    try {
      if (editData.type === "income") {
        await apiService.updateIncome(editData._id, editData);
      } else {
        await apiService.updateExpense(editData._id, editData);
      }
      setTransactions((prev) =>
        prev.map((t) => (t._id === editData._id ? { ...editData } : t))
      );
      setShowEditModal(false);
      setEditData(null);
    } catch (err) {
      alert("Update failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }, [editData]);

  const sortIcon = useCallback(
    (field) =>
      sortBy === field ? (sortOrder === "asc" ? "↑" : "↓") : "↕",
    [sortBy, sortOrder]
  );

  const deferredTransactions = useDeferredValue(transactions);

  const filteredSortedTransactions = useMemo(() => {
    let data = deferredTransactions;
    if (filterType !== "all") {
      data = data.filter((t) => t.type === filterType);
    }

    return data.sort((a, b) => {
      let valA = sortBy === "amount" ? Number(a.amount) : a[sortBy] || "";
      let valB = sortBy === "amount" ? Number(b.amount) : b[sortBy] || "";

      if (typeof valA === "string" && typeof valB === "string") {
        const cmp = valA.localeCompare(valB);
        return sortOrder === "asc" ? cmp : -cmp;
      }

      return sortOrder === "asc" ? valA - valB : valB - valA;
    });
  }, [deferredTransactions, filterType, sortBy, sortOrder]);

  const paginationData = useMemo(() => {
    const totalPages = Math.max(
      1,
      Math.ceil(filteredSortedTransactions.length / ITEMS_PER_PAGE)
    );
    const currentData = filteredSortedTransactions.slice(
      (currentPage - 1) * ITEMS_PER_PAGE,
      currentPage * ITEMS_PER_PAGE
    );
    return { totalPages, currentData };
  }, [filteredSortedTransactions, currentPage]);

  if (loading) {
    return (
      <Container className="py-4 text-center text-light">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2">Loading transactions...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Row className="justify-content-end mb-4">
        <Col xs={12} lg={4} className="text-lg-end text-start mt-2 mt-lg-0">
          <div className="d-flex flex-row justify-content-between justify-content-lg-end gap-2">
            <AddIncome onIncomeAdded={handleIncomeAdded} />
            <AddExpence onExpenseAdded={handleExpenseAdded} />
          </div>
        </Col>
      </Row>

      <Controls
        sortBy={sortBy}
        sortOrder={sortOrder}
        filterType={filterType}
        toggleSort={toggleSort}
        setFilterType={setFilterType}
        setCurrentPage={setCurrentPage}
        toggleColumn={toggleColumn}
        visibleColumns={visibleColumns}
        sortIcon={sortIcon}
      />

      <TransactionsTable
        data={paginationData.currentData}
        visibleColumns={visibleColumns}
        onEditClick={onEditClick}
      />

      {paginationData.totalPages > 1 && (
        <PaginationControls
          currentPage={currentPage}
          totalPages={paginationData.totalPages}
          setCurrentPage={setCurrentPage}
        />
      )}

      <EditModal
        show={showEditModal}
        editData={editData}
        saving={saving}
        onHide={() => setShowEditModal(false)}
        setEditData={setEditData}
        onSave={handleSaveEdit}
      />
    </Container>
  );
};

const Controls = React.memo(
  ({
    sortBy,
    sortOrder,
    filterType,
    toggleSort,
    setFilterType,
    setCurrentPage,
    toggleColumn,
    visibleColumns,
    sortIcon,
  }) => (
    <div className="d-flex flex-wrap justify-content-between justify-content-lg-evenly align-items-center mb-3 gap-2">
      <ButtonGroup>
        {["transactionDate", "type", "amount"].map((field) => (
          <Button
            key={field}
            size="sm"
            variant={sortBy === field ? "primary" : "outline-primary"}
            onClick={() => toggleSort(field)}
          >
            {field === "transactionDate" ? "Date" : field.charAt(0).toUpperCase() + field.slice(1)}{" "}
            {sortIcon(field)}
          </Button>
        ))}
      </ButtonGroup>

      <ButtonGroup>
        {["all", "income", "expense"].map((type) => (
          <Button
            key={type}
            size="sm"
            variant={filterType === type ? "success" : "outline-success"}
            onClick={() => {
              setFilterType(type);
              setCurrentPage(1);
            }}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </Button>
        ))}
      </ButtonGroup>

      <Dropdown>
        <Dropdown.Toggle size="sm" variant="dark" id="dropdown-columns">
          Columns
        </Dropdown.Toggle>
        <Dropdown.Menu align="end" className="p-2">
          {COLUMN_DEFINITIONS.map((col) => (
            <Form.Check
              key={col.key}
              type="checkbox"
              id={`col-${col.key}`}
              label={col.label}
              className="my-2"
              checked={!!visibleColumns[col.key]}
              onChange={() => toggleColumn(col.key)}
            />
          ))}
        </Dropdown.Menu>
      </Dropdown>
    </div>
  )
);

const TransactionsTable = React.memo(({ data, visibleColumns, onEditClick }) => (
  <div className="table-responsive col-12">
    <Table striped bordered hover variant="dark" className="mb-0">
      <thead>
        <tr>
          {COLUMN_DEFINITIONS.map(
            (col) =>
              visibleColumns[col.key] && <th key={col.key}>{col.renderHeader()}</th>
          )}
        </tr>
      </thead>
      <tbody>
        {data.length > 0 ? (
          data.map((t) => (
            <tr key={t._id}>
              {COLUMN_DEFINITIONS.map(
                (col) =>
                  visibleColumns[col.key] && (
                    <td key={col.key}>
                      {col.key === "actions"
                        ? col.renderCell(t, onEditClick)
                        : col.renderCell(t)}
                    </td>
                  )
              )}
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={Object.values(visibleColumns).filter(Boolean).length} className="text-center">
              No transactions found
            </td>
          </tr>
        )}
      </tbody>
    </Table>
  </div>
));

const PaginationControls = React.memo(({ currentPage, totalPages, setCurrentPage }) => (
  <div className="d-flex justify-content-center mt-3">
    <Pagination className={styles.customPagination}>
      <Pagination.Prev
        disabled={currentPage === 1}
        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
      />
      {[...Array(totalPages)].map((_, i) => (
        <Pagination.Item
          key={i}
          active={currentPage === i + 1}
          onClick={() => setCurrentPage(i + 1)}
        >
          {i + 1}
        </Pagination.Item>
      ))}
      <Pagination.Next
        disabled={currentPage === totalPages}
        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
      />
    </Pagination>
  </div>
));

const EditModal = React.memo(({ show, editData, saving, onHide, setEditData, onSave }) => (
  <Modal show={show} onHide={onHide} centered>
    <Modal.Header closeButton>
      <Modal.Title>Edit Transaction</Modal.Title>
    </Modal.Header>
    <Modal.Body>{editData ? <EditForm editData={editData} setEditData={setEditData} /> : "Loading..."}</Modal.Body>
    <Modal.Footer>
      <Button variant="secondary" onClick={onHide} disabled={saving}>
        Cancel
      </Button>
      <Button variant="success" onClick={onSave} disabled={saving}>
        {saving ? "Saving..." : "Save"}
      </Button>
    </Modal.Footer>
  </Modal>
));

const EditForm = React.memo(({ editData, setEditData }) => (
  <Form>
    <Form.Group className="mb-2" controlId="editDescription">
      <Form.Label>Description</Form.Label>
      <Form.Control
        value={editData.description || ""}
        onChange={(e) => setEditData((prev) => ({ ...prev, description: e.target.value }))}
      />
    </Form.Group>
    <Row className="g-2">
      <Col xs={6}>
        <Form.Group controlId="editAmount">
          <Form.Label>Amount</Form.Label>
          <Form.Control
            type="number"
            value={editData.amount}
            onChange={(e) => setEditData((prev) => ({ ...prev, amount: e.target.value }))}
          />
        </Form.Group>
      </Col>
      <Col xs={6}>
        <Form.Group controlId="editType">
          <Form.Label>Type</Form.Label>
          <Form.Select
            value={editData.type}
            onChange={(e) => setEditData((prev) => ({ ...prev, type: e.target.value }))}
          >
            <option value="income">income</option>
            <option value="expense">expense</option>
          </Form.Select>
        </Form.Group>
      </Col>
    </Row>
    <Form.Group className="mt-2" controlId="editCategory">
      <Form.Label>Category</Form.Label>
      <Form.Control
        value={editData.category || ""}
        onChange={(e) => setEditData((prev) => ({ ...prev, category: e.target.value }))}
      />
    </Form.Group>
    <Form.Group className="mt-2" controlId="editDate">
      <Form.Label>Date</Form.Label>
      <Form.Control
        type="date"
        value={
          editData.transactionDate
            ? new Date(editData.transactionDate).toISOString().slice(0, 10)
            : ""
        }
        onChange={(e) =>
          setEditData((prev) => ({ ...prev, transactionDate: e.target.value }))
        }
      />
    </Form.Group>
  </Form>
));

export default TransactionHistory;
