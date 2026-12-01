import { Request, Response } from 'express';
import { User } from '../models/Auth/User.model';
import { AdminSetting } from '../models/Auth/AdminSetting.model';
import { generateResetCode, getDateTimeSQL } from '../services/token.service';
import { sendEmail, buildResetEmail } from '../services/email.service';
import { env } from '../config/env';

// PHP: forgot_password.php
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email_id } = req.body;
    
    // PHP: $email = htmlentities(trim($_POST['email_id']))
    const email = email_id?.trim();

    if (!email) {
      res.status(400).json({ success: false, message: 'Email is required' });
      return;
    }

    // PHP: $code = rand(1000,9999)
    const code = generateResetCode();
    const forgotDate = getDateTimeSQL();

    // An address is eligible only when it is linked to a stored account.
    const admin = await AdminSetting.findOne({ email });

    if (admin) {
      // PHP: Admin - UPDATE tbl_settings SET code='$code', forgot_date='...' WHERE email='$email'
      await AdminSetting.findOneAndUpdate(
        { email: email },
        { 
          code: code,
          forgot_date: new Date()
        }
      );
      
      // PHP: $type=1 (Admin)
      const resetLink = `${env.APP_URL}/reset-password?code=${code}&type=1`;
      const emailHtml = buildResetEmail(email, code, resetLink);
      
      const sent = await sendEmail({
        to: email,
        subject: 'Change Your Password',
        html: emailHtml
      });

      if (sent) {
        res.status(200).json({ success: true, message: 'Reset instructions sent' });
      } else {
        res.status(502).json({ success: false, message: 'Unable to send reset instructions. Please try again later.' });
      }
      return;
    } else {
      // PHP: Regular User - UPDATE tbl_users SET code='$code', forgot_date='...' WHERE user_email='$email'
      const user = await User.findOne({ user_email: email });
      
      if (!user) {
        res.status(404).json({ success: false, message: 'No account was found with that email address' });
        return;
      }

      await User.findOneAndUpdate(
        { user_email: email },
        {
          code: code,
          forgot_date: new Date()
        }
      );

      // PHP: $type=2 (Regular User)
      const resetLink = `${env.APP_URL}/reset-password?code=${code}&type=2`;
      const emailHtml = buildResetEmail(email, code, resetLink);
      
      const sent = await sendEmail({
        to: email,
        subject: 'Change Your Password',
        html: emailHtml
      });

      if (sent) {
        res.status(200).json({ success: true, message: 'Reset instructions sent' });
      } else {
        res.status(502).json({ success: false, message: 'Unable to send reset instructions. Please try again later.' });
      }
      return;
    }

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ success: false, message: 'Unable to process the request right now. Please try again.' });
  }
};
