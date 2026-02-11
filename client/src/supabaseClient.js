import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

// Create Supabase client (or null if not configured)
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    })
  : null;

export const isSupabaseEnabled = () => !!supabase;

// Helper: Check if we should use Supabase or REST API
export const getApiMode = () => {
  return isSupabaseEnabled() ? 'supabase' : 'rest';
};

// Example: Fetch orders using Supabase
export const fetchOrdersFromSupabase = async () => {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }

  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      customers (name, email, phone),
      drivers (user_id, users(name)),
      vehicles (vehicle_number, vehicle_type)
    `)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
};

// Example: Subscribe to real-time order updates
export const subscribeToOrders = (callback) => {
  if (!supabase) {
    console.warn('Supabase not configured, real-time disabled');
    return null;
  }

  const subscription = supabase
    .channel('orders_channel')
    .on(
      'postgres_changes',
      {
        event: '*', // INSERT, UPDATE, DELETE
        schema: 'public',
        table: 'orders'
      },
      (payload) => {
        callback(payload);
      }
    )
    .subscribe();

  return subscription;
};

// Example: Fetch predictions
export const fetchPredictionsFromSupabase = async () => {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }

  // Call the stored procedure we'll create in Supabase
  const { data, error } = await supabase.rpc('get_demand_predictions');

  if (error) throw error;
  return data;
};

// Example: Authentication with Supabase
export const signInWithSupabase = async (email, password) => {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw error;
  return data;
};

export const signUpWithSupabase = async (email, password, userData) => {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: userData // Additional user metadata
    }
  });

  if (error) throw error;
  return data;
};

export const signOutFromSupabase = async () => {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }

  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

// Example: Get current user
export const getCurrentUser = async () => {
  if (!supabase) {
    return null;
  }

  const { data: { user } } = await supabase.auth.getUser();
  return user;
};

export default supabase;
