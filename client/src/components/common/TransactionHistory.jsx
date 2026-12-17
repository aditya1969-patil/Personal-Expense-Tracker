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
import { pendingTransactions } from "../../utils/outbox";
import AddIncome from "./AddIncome.jsx";
import AddExpence from "./AddExpence.jsx";
import styles from "./TrancactionHistory.module.css";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  dateInputIST,
  formatDateIST,
  formatMoney,
} from "../../utils/format";

const ITEMS_PER_PAGE = 5;

const displayCategory = (t) =>
  t.category === "Other" && t.customCategory ? t.customCategory : t.category || "-";

const COLUMN_DEFINITIONS = Object.freeze([
  {
    key: "date",
    label: "Date",
    renderHeader: () => "Date",
    renderCell: (t) => formatDateIST(t.transactionDate),
    sortableField: "transactionDate",
  },
  {
    key: "description",
    label: "Description",
    renderHeader: () => "Description",
    renderCell: (t) => (
      <>
        {t.description || "-"}
        {t.pending && <span className="badge bg-warning text-dark ms-2">Pending sync</span>}
      </>
    ),
  },
  {
    key: "category",
    label: "Category",
    renderHeader: () => "Category",
    renderCell: (t) => displayCategory(t),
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
        {t.type === "income" ? "+" : "-"}{formatMoney(t.amount)}
      </div>
    ),
    sortableField: "amount",
  },
  {
    key: "actions",
    label: "Actions",
    renderHeader: () => "Actions",
    renderCell: (t, onEditClick, onDeleteClick) =>
      t.pending ? (
        <span className="text-muted small">Syncs when online</span>
      ) : (
        <div className="d-flex gap-1">
          <Button size="sm" variant="primary" onClick={() => onEditClick(t)}>
            Edit
          </Button>
          <Button size="sm" variant="outline-danger" onClick={() => onDeleteClick(t)}>
            Delete
          </Button>
        </div>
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
  const [search, setSearch] = useState("");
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
  const [editError, setEditError] = useState("");

  const navigate = useNavigate();

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [incomesRes, expensesRes] = await Promise.all([
        apiService.getIncomes(),
        apiService.getExpenses(),
      ]);
      if (!incomesRes.success || !expensesRes.success) {
        setError(
          incomesRes.message || expensesRes.message || "Failed to load transactions."
        );
        return;
      }
      setTransactions([
        ...pendingTransactions(),
        ...(incomesRes.data || []).map((t) => ({ ...t, type: "income" })),
        ...(expensesRes.data || []).map((t) => ({ ...t, type: "expense" })),
      ]);
    } catch {
      setError("Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Single effect: check login, then fetch once (was fetching twice on mount).
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }
    fetchTransactions();
  }, [navigate, fetchTransactions]);

  const handleAdded = useCallback(async () => {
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
    setEditError("");
    setShowEditModal(true);
  }, []);

  const onDeleteClick = useCallback(async (transaction) => {
    const label = `${transaction.description || "this transaction"} (${formatMoney(transaction.amount)})`;
    if (!window.confirm(`Delete ${label}?`)) return;
    const result =
      transaction.type === "income"
        ? await apiService.deleteIncome(transaction._id)
        : await apiService.deleteExpense(transaction._id);
    if (!result.success) {
      setError(result.message || "Delete failed. Please try again.");
      return;
    }
    setTransactions((prev) => prev.filter((t) => t._id !== transaction._id));
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!editData) return;
    if (Number(editData.amount) <= 0) {
      setEditError("Amount must be greater than 0.");
      return;
    }
    if (
      editData.type === "expense" &&
      editData.category === "Other" &&
      !String(editData.customCategory || "").trim()
    ) {
      setEditError("Please enter your custom category.");
      return;
    }
    setSaving(true);
    setEditError("");
    try {
      // Type is fixed (income stays income, expense stays expense) — the old
      // modal let you switch type but the server ignored it, so the UI lied.
      const payload = {
        amount: parseFloat(editData.amount),
        description: editData.description,
        category: editData.category,
        customCategory:
          editData.type === "expense" && editData.category === "Other"
            ? editData.customCategory
            : undefined,
        transactionDate: editData.transactionDate,
      };
      const result =
        editData.type === "income"
          ? await apiService.updateIncome(editData._id, payload)
          : await apiService.updateExpense(editData._id, payload);

      if (!result.success) {
        setEditError(result.message || "Update failed. Please try again.");
        return;
      }
      const saved = { ...result.data, type: editData.type };
      setTransactions((prev) =>
        prev.map((t) => (t._id === editData._id ? saved : t))
      );
      setShowEditModal(false);
      setEditData(null);
    } catch (err) {
      setEditError(err.message || "Update failed. Please try again.");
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
  const deferredSearch = useDeferredValue(search);

  const filteredSortedTransactions = useMemo(() => {
    let data = deferredTransactions;
    if (filterType !== "all") {
      data = data.filter((t) => t.type === filterType);
    }
    const query = deferredSearch.trim().toLowerCase();
    if (query) {
      data = data.filter((t) =>
        [t.description, displayCategory(t), t.category]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(query))
      );
    }

    // Copy before sorting — never mutate state in place.
    return [...data].sort((a, b) => {
      if (sortBy === "amount") {
        return sortOrder === "asc"
          ? Number(a.amount) - Number(b.amount)
          : Number(b.amount) - Number(a.amount);
      }
      if (sortBy === "transactionDate") {
        const diff = new Date(a.transactionDate) - new Date(b.transactionDate);
        return sortOrder === "asc" ? diff : -diff;
      }
      const cmp = String(a[sortBy] || "").localeCompare(String(b[sortBy] || ""));
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [deferredTransactions, deferredSearch, filterType, sortBy, sortOrder]);

  const paginationData = useMemo(() => {
    const totalPages = Math.max(
      1,
      Math.ceil(filteredSortedTransactions.length / ITEMS_PER_PAGE)
    );
    const page = Math.min(currentPage, totalPages);
    const currentData = filteredSortedTransactions.slice(
      (page - 1) * ITEMS_PER_PAGE,
      page * ITEMS_PER_PAGE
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
            <AddIncome onIncomeAdded={handleAdded} />
            <AddExpence onExpenseAdded={handleAdded} />
          </div>
        </Col>
      </Row>

      <Controls
        sortBy={sortBy}
        sortOrder={sortOrder}
        filterType={filterType}
        search={search}
        setSearch={(value) => {
          setSearch(value);
          setCurrentPage(1);
        }}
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
        onDeleteClick={onDeleteClick}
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
        error={editError}
        onHide={() => setShowEditModal(false)}
        setEditData={setEditData}
        onSave={handleSaveEdit}
      />
    </Container>
  );
};

const Controls = React.memo(
  ({
    filterType,
    search,
    setSearch,
    toggleSort,
    setFilterType,
    setCurrentPage,
    toggleColumn,
    visibleColumns,
    sortIcon,
  }) => (
    <div className="d-flex flex-wrap justify-content-between justify-content-lg-evenly align-items-center mb-3 gap-2">
      <Form.Control
        type="search"
        placeholder="Search description or category..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ maxWidth: "260px" }}
        aria-label="Search transactions"
      />
      <ButtonGroup>
        {["transactionDate", "type", "amount"].map((field) => (
          <Button
            key={field}
            size="sm"
            variant="outline-primary"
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

const TransactionsTable = React.memo(({ data, visibleColumns, onEditClick, onDeleteClick }) => (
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
                        ? col.renderCell(t, onEditClick, onDeleteClick)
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

const EditModal = React.memo(({ show, editData, saving, error, onHide, setEditData, onSave }) => (
  <Modal show={show} onHide={onHide} centered>
    <Modal.Header closeButton>
      <Modal.Title>Edit Transaction</Modal.Title>
    </Modal.Header>
    <Modal.Body>
      {error && <Alert variant="danger">{error}</Alert>}
      {editData ? <EditForm editData={editData} setEditData={setEditData} /> : "Loading..."}
    </Modal.Body>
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

const EditForm = React.memo(({ editData, setEditData }) => {
  const categories =
    editData.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return (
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
              min="0.01"
              step="0.01"
              value={editData.amount}
              onChange={(e) => setEditData((prev) => ({ ...prev, amount: e.target.value }))}
            />
          </Form.Group>
        </Col>
        <Col xs={6}>
          <Form.Group controlId="editType">
            <Form.Label>Type</Form.Label>
            {/* Type cannot be switched here; delete and re-add to change it. */}
            <Form.Control value={editData.type} disabled readOnly />
          </Form.Group>
        </Col>
      </Row>
      <Form.Group className="mt-2" controlId="editCategory">
        <Form.Label>Category</Form.Label>
        <Form.Select
          value={editData.category || ""}
          onChange={(e) => setEditData((prev) => ({ ...prev, category: e.target.value }))}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </Form.Select>
      </Form.Group>
      {editData.type === "expense" && editData.category === "Other" && (
        <Form.Group className="mt-2" controlId="editCustomCategory">
          <Form.Label>Custom Category</Form.Label>
          <Form.Control
            value={editData.customCategory || ""}
            onChange={(e) =>
              setEditData((prev) => ({ ...prev, customCategory: e.target.value }))
            }
          />
        </Form.Group>
      )}
      <Form.Group className="mt-2" controlId="editDate">
        <Form.Label>Date</Form.Label>
        <Form.Control
          type="date"
          value={dateInputIST(editData.transactionDate)}
          onChange={(e) =>
            setEditData((prev) => ({ ...prev, transactionDate: e.target.value }))
          }
        />
      </Form.Group>
    </Form>
  );
});

export default TransactionHistory;
