import { Request, Response } from 'express';
import { User } from '../models/Auth/User.model';
import { AdminSetting } from '../models/Auth/AdminSetting.model';

// PHP: user_change_password.php
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { code, type, new_password, confirm_password } = req.body;

    // PHP: Check if passwords match
    if (new_password !== confirm_password) {
      res.status(400).json({ success: false, message: 'Passwords do not match' });
      return;
    }

    // PHP: if($type=='1') - Admin
    if (type === '1') {
      // PHP: UPDATE tbl_settings SET Password='$new_password', pass_real='$new_password' WHERE code='$code'
      const admin = await AdminSetting.findOne({ code: code });
      
      if (!admin) {
        res.status(400).json({ success: false, message: 'This reset link is invalid or has already been used. Request a new one.' });
        return;
      }

      await AdminSetting.findOneAndUpdate(
        { code: code },
        {
          Password: new_password,
          pass_real: new_password,
          code: '' // Clear the code after use
        }
      );

      res.status(200).json({ success: true, message: 'Password reset successfully' });
      return;
    } else {
      // PHP: Regular User - UPDATE tbl_users SET user_password='$new_password' WHERE code='$code'
      const user = await User.findOne({ code: code });
      
      if (!user) {
        res.status(400).json({ success: false, message: 'This reset link is invalid or has already been used. Request a new one.' });
        return;
      }

      await User.findOneAndUpdate(
        { code: code },
        {
          user_password: new_password,
          code: '' // Clear the code after use
        }
      );

      res.status(200).json({ success: true, message: 'Password reset successfully' });
      return;
    }

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Unable to reset the password right now. Please try again.' });
  }
};

// PHP: Display reset password form (GET request)
export const showResetPasswordForm = async (req: Request, res: Response): Promise<void> => {
  try {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const type = typeof req.query.type === 'string' ? req.query.type : '';

    if (!code || !type) {
      res.status(400).json({ success: false, message: 'Reset link is missing required information' });
      return;
    }

    // Check if code exists
    if (type === '1') {
      const admin = await AdminSetting.findOne({ code: code });
      if (!admin) {
        res.status(400).json({ success: false, message: 'This reset link is invalid or has already been used. Request a new one.' });
        return;
      }
    } else {
      const user = await User.findOne({ code: code });
      if (!user) {
        res.status(400).json({ success: false, message: 'This reset link is invalid or has already been used. Request a new one.' });
        return;
      }
    }

    // Render reset password form (will be handled by frontend)
    res.json({
      success: true,
      code: code,
      type: type
    });

  } catch (error) {
    console.error('Show reset form error:', error);
    res.status(500).json({ success: false, message: 'Unable to validate the reset link right now. Please try again.' });
  }
};
