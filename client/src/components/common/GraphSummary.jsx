import React, { useEffect, useState, useRef } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import apiService from "../services/api.js";
import { currentYearIST, formatMoney } from "../../utils/format";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const monthNames = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const GraphSummary = () => {
  const [chartType, setChartType] = useState("monthly-expense-bar");
  const [year, setYear] = useState(currentYearIST());
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const chartRef = useRef();
  useEffect(() => {
    const fetchData = async () => {
      const type = chartType.includes("monthly") ? "monthly" : "yearly";
      setLoading(true);
      setError("");
      try {
        const summaryData = await apiService.getSummary(type, year);

        const formattedData = summaryData.map((item) => ({
          label:
            type === "monthly"
              ? `${monthNames[item._id - 1] || "Unknown"} ${item.year || year}`
              : item._id.toString(),
          income: item.totalIncome || 0,
          expense: item.totalExpense || 0,
        }));

        setData(formattedData);
      } catch (err) {
        // Error state, not a stuck "Loading chart data...".
        setData([]);
        setError(err.message || "Failed to load chart data. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [chartType, year]);

  const getTooltipOptions = () => {
    return {
      enabled: true,
      position: 'nearest',
      intersect: false,
      backgroundColor: '#1a2b3c',
      titleColor: '#fff',
      bodyColor: '#fff',
      borderColor: '#4fd1c5',
      borderWidth: 1,
      cornerRadius: 8,
      padding: 12,
      displayColors: true,
      usePointStyle: true,
      boxPadding: 6,
      callbacks: {
        title: (context) => {
          return context[0].label;
        },
        label: (context) => {
          const label = context.dataset.label || '';
          const value = context.parsed.y;
          return `${label}: ${formatMoney(value)}`;
        },
        labelColor: (context) => {
          return {
            backgroundColor: context.dataset.borderColor,
            borderColor: context.dataset.borderColor,
            borderRadius: 2,
          };
        }
      },

      animation: {
        duration: 200
      },
      
      rtl: false,
      textDirection: 'ltr'
    };
  };

  const getChartData = () => {
    const labels = data.map(item => item.label);
    const expenses = data.map(item => item.expense);
    const incomes = data.map(item => item.income);

    const isBarChart = chartType.includes("bar");
    const isMonthly = chartType.includes("monthly");

    if (isBarChart) {
      return {
        labels,
        datasets: [
          {
            label: isMonthly ? 'Monthly Expense' : 'Yearly Expense',
            data: expenses,
            backgroundColor: '#ff6b6b',
            borderColor: '#ff6b6b',
            borderWidth: 2,
            borderRadius: 8,
            borderSkipped: false,
            hoverBackgroundColor: '#ff8787',
            hoverBorderColor: '#ff8787',
            hoverBorderWidth: 2,
          }
        ]
      };
    } else {
      return {
        labels,
        datasets: [
          {
            label: isMonthly ? 'Monthly Income' : 'Yearly Income',
            data: incomes,
            borderColor: '#4fd1c5',
            backgroundColor: 'rgba(79, 209, 197, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#4fd1c5',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 8,
            pointHoverBackgroundColor: '#4fd1c5',
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 3,
          },
          {
            label: isMonthly ? 'Monthly Expense' : 'Yearly Expense',
            data: expenses,
            borderColor: '#ff6b6b',
            backgroundColor: 'rgba(255, 107, 107, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#ff6b6b',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 8,
            pointHoverBackgroundColor: '#ff6b6b',
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 3,
          }
        ]
      };
    }
  };

  const getChartOptions = () => {
    return {
      responsive: true,
      maintainAspectRatio: false,
    
      interaction: {
        mode: 'nearest',
        axis: 'x',
        intersect: false
      },
      
      hover: {
        mode: 'nearest',
        axis: 'x',
        intersect: false,
        animationDuration: 0
      },

      plugins: {
        legend: {
          position: 'top',
          labels: {
            color: '#fff',
            font: {
              size: 12,
              family: "'Inter', sans-serif"
            },
            usePointStyle: true,
            padding: 20
          }
        },
        tooltip: getTooltipOptions()
      },
      
      scales: {
        x: {
          grid: {
            color: 'rgba(255, 255, 255, 0.1)',
            drawBorder: false
          },
          ticks: {
            color: '#fff',
            font: {
              size: 11
            }
          }
        },
        y: {
          beginAtZero: true,
          grid: {
            color: 'rgba(255, 255, 255, 0.1)',
            drawBorder: false
          },
          ticks: {
            color: '#fff',
            font: {
              size: 11
            },
            callback: function(value) {
              return formatMoney(value);
            }
          }
        }
      },
      
      animation: {
        duration: 1000,
        easing: 'easeOutQuart'
      },
      
      elements: {
        bar: {
          hoverBackgroundColor: '#ff8787'
        },
        point: {
          hoverBackgroundColor: '#fff',
          hoverBorderColor: '#4fd1c5'
        }
      },
      
      onHover: (event, chartElements) => {
        if (event.native) {
          const canvas = event.native.target;
          if (chartElements && chartElements.length > 0) {
            canvas.style.cursor = 'pointer';
          } else {
            canvas.style.cursor = 'default';
          }
        }
      }
    };
  };

  const renderChart = () => {
    const isBarChart = chartType.includes("bar");

    if (loading || error || data.length === 0) {
      return (
        <div style={{
          color: error ? '#ff8787' : '#fff',
          textAlign: 'center',
          height: '400px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 20px'
        }}>
          {loading
            ? "Loading chart data..."
            : error || "No data yet. Add income or expense to see the chart."}
        </div>
      );
    }

    const chartData = getChartData();
    const options = getChartOptions();

    return (
      <div style={{ 
        height: '400px', 
        width: '100%',
        position: 'relative'
      }}>
        {isBarChart ? (
          <Bar 
            ref={chartRef}
            data={chartData} 
            options={options}
          />
        ) : (
          <Line 
            ref={chartRef}
            data={chartData} 
            options={options}
          />
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        backgroundColor: "#0c1821",
        minHeight: "100vh",
        padding: "40px 20px",
        color: "#fff",
        fontFamily: "'Inter', sans-serif"
      }}
    >
      <div style={{ maxWidth: "900px", margin: "0 auto", textAlign: "center" }}>
        <h2 style={{ marginBottom: "20px", fontWeight: 600 }}>Financial Summary</h2>
        <select
          value={chartType}
          onChange={(e) => setChartType(e.target.value)}
          style={{
            padding: "10px 15px",
            borderRadius: "8px",
            backgroundColor: "#1a2b3c",
            color: "#fff",
            border: "1px solid #333",
            marginBottom: "30px",
            fontSize: "14px",
            cursor: "pointer"
          }}
        >
          <option value="monthly-expense-bar">Monthly Expense (Bar)</option>
          <option value="yearly-expense-bar">Yearly Expense (Bar)</option>
          <option value="monthly-income-line">Monthly Income vs Expense (Line)</option>
          <option value="yearly-income-line">Yearly Income vs Expense (Line)</option>
        </select>
        {chartType.includes("monthly") && (
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label="Year"
            style={{
              padding: "10px 15px",
              borderRadius: "8px",
              backgroundColor: "#1a2b3c",
              color: "#fff",
              border: "1px solid #333",
              marginBottom: "30px",
              marginLeft: "10px",
              fontSize: "14px",
              cursor: "pointer"
            }}
          >
            {Array.from({ length: 6 }, (_, i) => currentYearIST() - i).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        )}

        {renderChart()}
      </div>
    </div>
  );
};

export default GraphSummary;