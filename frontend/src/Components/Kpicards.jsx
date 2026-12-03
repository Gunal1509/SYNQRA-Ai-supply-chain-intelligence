
import "../styles/Dashboardlayout.css";

const Kpicards = ({
  totalOrders = 0,
  activeShipments = 0,
  suppliers = 0,
  pendingOrders = 0,
  incompleteOrders = 0,
  deliveredOrders = 0
}) => {
  const cards = [
    {
      title: "Total Orders",
      value: totalOrders,
      icon: "📦",
      className: "kpi-blue"
    },
    {
      title: "Active Shipments",
      value: activeShipments,
      icon: "🚚",
      className: "kpi-purple"
    },
    {
      title: "Suppliers",
      value: suppliers,
      icon: "🏭",
      className: "kpi-green"
    },
    {
      title: "Pending Orders",
      value: pendingOrders,
      icon: "⏳",
      className: "kpi-orange"
    },
    {
      title: "Incomplete Orders",
      value: incompleteOrders,
      icon: "📋",
      className: "kpi-red"
    },
    {
      title: "Delivered Orders",
      value: deliveredOrders,
      icon: "✅",
      className: "kpi-teal"
    }
  ];

  return (
    <div className="kpi-container">
      {cards.map((card) => (
        <div
          className={`kpidata-container ${card.className}`}
          key={card.title}
        >
          <div className="kpi-card-top">
            <span className="kpi-icon" aria-hidden="true">
              {card.icon}
            </span>
          </div>

          <h3 className="kpi-title">{card.title}</h3>

          <p className="kpi-value">
            {Number(card.value).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
};

export default Kpicards;
