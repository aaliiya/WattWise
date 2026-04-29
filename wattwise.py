# ═══════════════════════════════════════════════════════════
#  WattWise — Smart Energy Intelligence  |  wattwise.py
#  Flask API Backend  (No database — stateless computation)
# ═══════════════════════════════════════════════════════════

from flask import Flask, request, jsonify, send_from_directory
from datetime import datetime
import math
import os

app = Flask(__name__, static_folder='.', static_url_path='')

# ── Constants ──────────────────────────────────────────────
SOLAR_UNITS_PER_KW_YEAR   = 1400
WIND_UNITS_PER_KW_YEAR    = 1800
EFFICIENCY_FACTOR          = 0.875
POST_INSTALL_BILL_FACTOR   = 0.10
UNITS_PER_KW_SOLAR_MONTH  = 120   # monthly kWh → solar kW
UNITS_PER_KW_WIND_MONTH   = 150   # monthly kWh → wind kW


# ═══════════════════════════════════════════════════════════
# SERVE FRONTEND
# ═══════════════════════════════════════════════════════════

@app.route('/')
def index():
    return send_from_directory('.', 'wattwise.html')

@app.route('/wattwise.css')
def serve_css():
    return send_from_directory('.', 'wattwise.css')

@app.route('/wattwise.js')
def serve_js():
    return send_from_directory('.', 'wattwise.js')


# ═══════════════════════════════════════════════════════════
# UTILITY FUNCTIONS
# ═══════════════════════════════════════════════════════════

def compute_solar(monthly_kwh: float, cost_per_kw: float = 70000) -> dict:
    """Size and cost a solar installation."""
    required_kw     = round(monthly_kwh / UNITS_PER_KW_SOLAR_MONTH, 3)
    install_cost    = round(required_kw * cost_per_kw)
    annual_gen      = round(required_kw * SOLAR_UNITS_PER_KW_YEAR * EFFICIENCY_FACTOR)
    return {
        'required_kw':   required_kw,
        'install_cost':  install_cost,
        'annual_gen_kwh': annual_gen,
        'cost_per_kw':   cost_per_kw,
    }


def compute_wind(monthly_kwh: float, cost_per_kw: float = 85000) -> dict:
    """Size and cost a wind installation."""
    required_kw     = round(monthly_kwh / UNITS_PER_KW_WIND_MONTH, 3)
    install_cost    = round(required_kw * cost_per_kw)
    annual_gen      = round(required_kw * WIND_UNITS_PER_KW_YEAR * EFFICIENCY_FACTOR)
    return {
        'required_kw':   required_kw,
        'install_cost':  install_cost,
        'annual_gen_kwh': annual_gen,
        'cost_per_kw':   cost_per_kw,
    }


def compute_roi(monthly_bill: float, install_cost: float) -> dict:
    """Compute savings, payback, and profit projections."""
    new_monthly_bill   = round(monthly_bill * POST_INSTALL_BILL_FACTOR, 2)
    monthly_saving     = round(monthly_bill - new_monthly_bill, 2)
    yearly_saving      = round(monthly_saving * 12, 2)
    payback_years      = round(install_cost / yearly_saving, 2) if yearly_saving > 0 else None
    roi_pct            = round((yearly_saving / install_cost) * 100, 2) if install_cost > 0 else 0
    saving_5yr         = round(yearly_saving * 5, 2)
    saving_10yr        = round(yearly_saving * 10, 2)
    net_profit_5yr     = round(saving_5yr - install_cost, 2)
    net_profit_10yr    = round(saving_10yr - install_cost, 2)

    return {
        'new_monthly_bill':  new_monthly_bill,
        'monthly_saving':    monthly_saving,
        'yearly_saving':     yearly_saving,
        'payback_years':     payback_years,
        'roi_percent':       roi_pct,
        'saving_5yr':        saving_5yr,
        'saving_10yr':       saving_10yr,
        'net_profit_5yr':    net_profit_5yr,
        'net_profit_10yr':   net_profit_10yr,
    }


def get_usage_category(monthly_kwh: float) -> str:
    if monthly_kwh < 100:
        return 'Low'
    elif monthly_kwh < 200:
        return 'Moderate'
    elif monthly_kwh < 400:
        return 'High'
    return 'Critical'


def validate_payload(data: dict) -> tuple[bool, str]:
    required = ['monthly_kwh', 'rate', 'monthly_bill']
    for field in required:
        if field not in data:
            return False, f"Missing required field: '{field}'"
        try:
            val = float(data[field])
            if val < 0:
                return False, f"Field '{field}' must be non-negative."
        except (TypeError, ValueError):
            return False, f"Field '{field}' must be a valid number."

    if not (4 <= float(data['rate']) <= 10):
        return False, "Electricity rate must be between ₹4 and ₹10."
    if float(data['monthly_kwh']) > 50000:
        return False, "Monthly kWh value seems unrealistically high."

    return True, ''


# ═══════════════════════════════════════════════════════════
# API ENDPOINT: POST /analyze
# ═══════════════════════════════════════════════════════════

@app.route('/analyze', methods=['POST'])
def analyze():
    """
    Accept a household energy profile and return a full analysis.

    Expected JSON body:
    {
        "household":        str   (optional),
        "monthly_kwh":      float (required),
        "rate":             float (required, ₹4–₹10),
        "monthly_bill":     float (required),
        "solar_kw":         float (optional — computed if omitted),
        "wind_kw":          float (optional),
        "efficiency_score": int   (optional, 0–100)
    }
    """
    if not request.is_json:
        return jsonify({'success': False, 'error': 'Content-Type must be application/json'}), 400

    data = request.get_json(force=True, silent=True)
    if data is None:
        return jsonify({'success': False, 'error': 'Invalid JSON body.'}), 400

    valid, err_msg = validate_payload(data)
    if not valid:
        return jsonify({'success': False, 'error': err_msg}), 422

    # Parse inputs
    household      = str(data.get('household', 'My Home'))[:80]
    monthly_kwh    = float(data['monthly_kwh'])
    rate           = float(data['rate'])
    monthly_bill   = float(data['monthly_bill'])
    eff_score      = int(data.get('efficiency_score', 50))
    solar_cost_kw  = float(data.get('solar_cost_per_kw', 70000))
    wind_cost_kw   = float(data.get('wind_cost_per_kw', 85000))

    # Clamp efficiency score
    eff_score = max(0, min(100, eff_score))

    # Derived calculations
    yearly_kwh     = round(monthly_kwh * 12, 2)
    yearly_bill    = round(monthly_bill * 12, 2)
    daily_kwh      = round(monthly_kwh / 30, 3)
    usage_category = get_usage_category(monthly_kwh)

    solar = compute_solar(monthly_kwh, solar_cost_kw)
    wind  = compute_wind(monthly_kwh, wind_cost_kw)
    roi   = compute_roi(monthly_bill, solar['install_cost'])

    # CO₂ offset estimate (India grid: ~0.82 kg CO₂ per kWh)
    co2_offset_kg_year   = round(solar['annual_gen_kwh'] * 0.82, 1)
    trees_equivalent     = round(co2_offset_kg_year / 21.77)  # avg tree absorbs ~21.77 kg CO₂/yr

    # Response payload
    response = {
        'success':    True,
        'timestamp':  datetime.now().isoformat(),
        'household':  household,

        'consumption': {
            'daily_kwh':   daily_kwh,
            'monthly_kwh': monthly_kwh,
            'yearly_kwh':  yearly_kwh,
            'category':    usage_category,
        },

        'billing': {
            'rate_per_kwh':  rate,
            'monthly_bill':  round(monthly_bill, 2),
            'yearly_bill':   yearly_bill,
        },

        'solar': solar,
        'wind':  wind,

        'roi': roi,

        'efficiency': {
            'score':    eff_score,
            'category': usage_category,
            'tag':      _get_tag(monthly_kwh),
        },

        'environmental': {
            'co2_offset_kg_year':  co2_offset_kg_year,
            'trees_equivalent':    trees_equivalent,
        },

        'projections': {
            '1_month':  monthly_bill,
            '1_year':   yearly_bill,
            '5_years':  round(yearly_bill * 5, 2),
            '10_years': round(yearly_bill * 10, 2),
            '5yr_saving_with_solar':  roi['saving_5yr'],
            '10yr_saving_with_solar': roi['saving_10yr'],
            '5yr_net_profit':  roi['net_profit_5yr'],
            '10yr_net_profit': roi['net_profit_10yr'],
        },
    }

    return jsonify(response), 200


def _get_tag(monthly_kwh: float) -> str:
    if monthly_kwh < 100:   return 'Optimized Home'
    if monthly_kwh < 200:   return 'Balanced Household'
    if monthly_kwh < 400:   return 'Energy-Intensive Household'
    return 'High Energy Risk Zone'


# ═══════════════════════════════════════════════════════════
# HEALTH CHECK
# ═══════════════════════════════════════════════════════════

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'service': 'WattWise API',
        'version': '1.0.0',
        'timestamp': datetime.now().isoformat(),
    }), 200


# ═══════════════════════════════════════════════════════════
# ERROR HANDLERS
# ═══════════════════════════════════════════════════════════

@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': 'Endpoint not found.'}), 404

@app.errorhandler(405)
def method_not_allowed(e):
    return jsonify({'error': 'Method not allowed.'}), 405

@app.errorhandler(500)
def internal_error(e):
    return jsonify({'error': 'Internal server error.'}), 500


# ═══════════════════════════════════════════════════════════
# ENTRY POINT
# ═══════════════════════════════════════════════════════════

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f'\n⚡ WattWise API  →  http://localhost:{port}')
    print(f'   POST /analyze  — Energy analysis endpoint')
    print(f'   GET  /health   — Service health check\n')
    app.run(debug=True, host='0.0.0.0', port=port)
