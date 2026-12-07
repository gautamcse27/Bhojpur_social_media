import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Landmark,
  UserPlus,
  LoaderCircle,
} from 'lucide-react';
import api from '../services/api';

export default function Register() {
  const navigate = useNavigate();

  const [masters, setMasters] = useState({
    departments: [],
    subdivisions: [],
    blocks: [],
  });

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    designation: '',
    departmentId: '',
    level: 'block',
    subdivisionId: '',
    blockId: '',
    facebookPageUrl: '',
    password: '',
  });

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingMasters, setLoadingMasters] = useState(true);

  // Load master data
  useEffect(() => {
    let active = true;

    async function loadMasters() {
      try {
        const { data } = await api.get('/admin/masters');

        if (active) {
          setMasters({
            departments: data.departments || [],
            subdivisions: data.subdivisions || [],
            blocks: data.blocks || [],
          });
        }
      } catch (error) {
        console.error(
          'Master data loading error:',
          error.response?.data || error
        );

        if (active) {
          setErr(
            error.response?.data?.message ||
            'Master data लोड नहीं हो सका। Backend API जाँचें।'
          );
        }
      } finally {
        if (active) {
          setLoadingMasters(false);
        }
      }
    }

    loadMasters();

    return () => {
      active = false;
    };
  }, []);

  // Handle normal input changes
  const change = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle level change
  const changeLevel = (e) => {
    const level = e.target.value;

    setForm((prev) => ({
      ...prev,
      level,
      subdivisionId: '',
      blockId: '',
    }));
  };

  // Handle subdivision change for subdivision-level officers
  const changeSubdivision = (e) => {
    setForm((prev) => ({
      ...prev,
      subdivisionId: e.target.value,
      blockId: '',
    }));
  };

  // All 14 blocks are displayed; no subdivision filter
  const blocks = masters.blocks;

  // Handle block selection and automatically set subdivision
  const changeBlock = (e) => {
    const blockId = e.target.value;

    const selectedBlock = masters.blocks.find(
      (block) => String(block.id) === String(blockId)
    );

    setForm((prev) => ({
      ...prev,
      blockId,
      subdivisionId: selectedBlock
        ? String(selectedBlock.subdivision_id)
        : '',
    }));
  };

  // Submit registration
  async function submit(e) {
    e.preventDefault();
    setErr('');

    if (!form.departmentId) {
      setErr('कृपया विभाग चुनें।');
      return;
    }

    if (
      form.level === 'subdivision' &&
      !form.subdivisionId
    ) {
      setErr('कृपया अनुमंडल चुनें।');
      return;
    }

    if (form.level === 'block' && !form.blockId) {
      setErr('कृपया प्रखंड चुनें।');
      return;
    }

    setBusy(true);

    try {
      const { data } = await api.post('/auth/register', form);

      setMsg(
        data.message ||
        'Registration सफल रहा। Admin Approval के बाद आपका Account सक्रिय होगा।'
      );

      setTimeout(() => navigate('/login'), 3500);
    } catch (error) {
      console.error(
        'Registration error:',
        error.response?.data || error
      );

      setErr(
        error.response?.data?.message ||
        'Registration असफल। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page register-page">
      <div className="auth-card wide">

        {/* Header */}
        <div className="auth-brand">
          <Landmark size={38} />
          <h1>भोजपुर जिला प्रशासन</h1>
          <p>पदाधिकारी पंजीकरण पोर्टल</p>
        </div>

        <h2>नया Registration</h2>

        <p className="muted">
          सभी विवरण सही भरें। आपका Account Admin Approval
          के बाद सक्रिय होगा।
        </p>

        {msg ? (
          <div className="alert success">
            {msg}
            <p>आपको Login पेज पर भेजा जा रहा है।</p>
            <Link to="/login">Login पर जाएँ</Link>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="form-grid">

              {/* Full name */}
              <div>
                <label>अधिकारी का पूरा नाम *</label>
                <input
                  name="fullName"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={change}
                  placeholder="पूरा नाम दर्ज करें"
                />
              </div>

              {/* Mobile */}
              <div>
                <label>मोबाइल नंबर *</label>
                <input
                  name="mobile"
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  maxLength="10"
                  value={form.mobile}
                  onChange={change}
                  placeholder="10 अंकों का मोबाइल नंबर"
                />
              </div>

              {/* Email */}
              <div>
                <label>ईमेल</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={change}
                  placeholder="example@gmail.com"
                />
              </div>

              {/* Designation */}
              <div>
                <label>पदनाम *</label>
                <input
                  name="designation"
                  required
                  value={form.designation}
                  onChange={change}
                  placeholder="जैसे: प्रखंड कृषि पदाधिकारी"
                />
              </div>

              {/* Department */}
              <div>
                <label>विभाग *</label>
                <select
                  required
                  name="departmentId"
                  value={form.departmentId}
                  onChange={change}
                  disabled={loadingMasters}
                >
                  <option value="">
                    {loadingMasters
                      ? 'विभाग लोड हो रहे हैं...'
                      : 'विभाग चुनें'}
                  </option>

                  {masters.departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Administrative level */}
              <div>
                <label>कार्य क्षेत्र का स्तर *</label>
                <select
                  name="level"
                  value={form.level}
                  onChange={changeLevel}
                >
                  <option value="district">जिला स्तर</option>
                  <option value="subdivision">अनुमंडल स्तर</option>
                  <option value="block">प्रखंड स्तर</option>
                </select>
              </div>

              {/* Subdivision dropdown for subdivision-level officers */}
              {form.level === 'subdivision' && (
                <div>
                  <label>अनुमंडल *</label>
                  <select
                    required
                    name="subdivisionId"
                    value={form.subdivisionId}
                    onChange={changeSubdivision}
                    disabled={loadingMasters}
                  >
                    <option value="">अनुमंडल चुनें</option>

                    {masters.subdivisions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* All 14 blocks in one dropdown */}
              {form.level === 'block' && (
                <div>
                  <label>प्रखंड *</label>
                  <select
                    required
                    name="blockId"
                    value={form.blockId}
                    onChange={changeBlock}
                    disabled={loadingMasters}
                  >
                    <option value="">प्रखंड चुनें</option>

                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  {form.blockId && (
                    <small className="muted">
                      अनुमंडल: {
                        masters.subdivisions.find(
                          (s) =>
                            String(s.id) ===
                            String(form.subdivisionId)
                        )?.name || ''
                      }
                    </small>
                  )}
                </div>
              )}

              {/* Facebook URL */}
              <div className="span-2">
                <label>आधिकारिक Facebook Page URL</label>
                <input
                  name="facebookPageUrl"
                  type="url"
                  value={form.facebookPageUrl}
                  onChange={change}
                  placeholder="https://www.facebook.com/..."
                />
              </div>

              {/* Password */}
              <div className="span-2">
                <label>पासवर्ड (कम से कम 8 अक्षर) *</label>
                <input
                  name="password"
                  type="password"
                  minLength="8"
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={change}
                  placeholder="अपना पासवर्ड दर्ज करें"
                />
              </div>

            </div>

            {/* Error message */}
            {err && (
              <div className="alert error">
                {err}
              </div>
            )}

            {/* Submit button */}
            <button
              className="primary full"
              type="submit"
              disabled={busy || loadingMasters}
            >
              {busy ? (
                <>
                  <LoaderCircle size={18} className="spin" />
                  Registration सबमिट हो रहा है...
                </>
              ) : (
                <>
                  <UserPlus size={18} />
                  Registration सबमिट करें
                </>
              )}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="auth-foot">
          पहले से पंजीकृत हैं?{' '}
          <Link to="/login">Login करें</Link>
        </div>

      </div>
    </div>
  );
}