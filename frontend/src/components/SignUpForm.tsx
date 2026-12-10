import React, { useState } from 'react';
import { supabase } from './supabaseClient.tsx';
import { Link } from 'react-router-dom';
import { ACCESS_CODE_MESSAGES, checkAccessCode } from '../utils/organizations';
import './Auth.css'

const SignUpForm: React.FC = () => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [accessCode, setAccessCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');

  const handleSignup = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      // An access code is required.
      // Check it first so a bad code gets a clear message.
      // The database enforces the same rules when the account is created.
      const { status, organizationName } = await checkAccessCode(accessCode);
      if (status !== 'ok') {
        setMessage(`Error: ${ACCESS_CODE_MESSAGES[status]}`);
        return;
      }

      // The code travels with the sign-up as user metadata, which the
      // handle_new_user() database trigger reads to place the user in the
      // organization and grant paid access.
      //
      // TODO (Natalie): add a "Full Name" field to this form and send it here as
      // `options: { data: { access_code: accessCode, full_name: fullName } }`.
      // handle_new_user() already copies `full_name` into profiles.full_name,
      // so no database change is needed. Until then every new user's name is
      // empty and the admin panel shows "—".
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { access_code: accessCode } },
      });

      if (error) {
        setMessage(`Error: ${error.message}`);
      } else {
        setMessage(
          `Please check your email to confirm your account! You are joining ${organizationName}.`
        );
        setEmail('');
        setPassword('');
        setAccessCode('');
      }
    } catch (err) {
      setMessage(`Error: ${err instanceof Error ? err.message : 'Unable to sign up'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="form-container">
        <form className="auth-form" onSubmit={handleSignup}>
          <h2>Sign Up</h2>
          <div className="inputs">
            <div className="input-div">
              <label htmlFor="email">Email:</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="input-div">
              <label htmlFor="password">Password:</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="input-div">
              <label htmlFor="accessCode">Access Code:</label>
              <input
                type="text"
                id="accessCode"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                autoComplete="off"
                required
              />
            </div>
          </div>
          <button type="submit" disabled={loading} className="submit-button">
            {loading ? 'Signing up...' : 'Sign Up'}
          </button>
          {message && <p className="message">{message}</p>}
        </form>
        <div>
          <Link to="/signin" className="sign-up-link">Already have an account? Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default SignUpForm;