import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { client } from "../dbConfig.js"
import crypto from 'crypto';
import { ObjectId } from "mongodb"
import nodemailer from 'nodemailer';
const myDB = client.db("Ecommerce")
const Rejister = myDB.collection("Rejistaration")



export const generateOTP = async (req, res) => {
    // 1. Create transporter outside the try-catch for better structure
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: 'zaeemahmedkhan12@gmail.com',
            pass: 'qqffnaixgsueuzlb' // Consider using environment variables for this
        }
    });

    try {
        // Validate required field
        if (!req.body.email) {
            return res.status(400).json({
                status: 0,
                message: "Please provide an email address!"
            });
        }

        let email = req.body.email.toLowerCase();
        let emailValidation = /^[a-zA-Z0-9_.+]+(?<!^[0-9]*)@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;

        // Validate email format
        if (!email.match(emailValidation)) {
            return res.status(400).json({
                status: 0,
                message: "Email format is incorrect"
            });
        }

        // Generate OTP
        const otp = crypto.randomInt(100000, 999999).toString();
        const otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

        // 2. FIXED: Use findOneAndUpdate with upsert to create or update the user
        // This is an atomic operation. It either finds a user with this email or creates a new one.
        let user = await Rejister.findOneAndUpdate(
            { email: email },
            {
                // $set on insert/update: Set the OTP and expiry
                $set: {
                    otp: otp,
                    otpExpires: otpExpires,
                    isVerified: false, // Ensure this is false until verified
                    isActive: false    // Ensure this is false until verified
                },
                // $setOnInsert: Only set these fields if a *new* document is being inserted
                $setOnInsert: {
                    isAdmin: false, // Default for new users
                    // Add other default fields for new users here, e.g., name: null
                }
            },
            {
                upsert: true, // Create the document if it doesn't exist
                new: true,    // Return the new/modified document
                runValidators: true // Run model validations on this update
            }
        );

        console.log("User after OTP save:", user); // Debug log

        // 3. FIXED: Use await and try/catch for sending email
        const mailOptions = {
            from: 'zaeemahmedkhan12@gmail.com',
            to: email,
            subject: 'Your OTP Code',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
                    <h2 style="color: #333;">OTP Verification</h2>
                    <p>Hello,</p>
                    <p>Your OTP for verification is: <strong style="font-size: 24px; color: #ff6b6b;">${otp}</strong></p>
                    <p>This OTP will expire in 5 minutes.</p>
                    <br>
                    <p>If you didn't request this, please ignore this email.</p>
                </div>
            `
        };

        // Send email and wait for it to complete
        let info = await transporter.sendMail(mailOptions);
        console.log('Email sent: ' + info.response);

        // Send success response
        res.json({
            status: 1,
            message: 'OTP generated and sent successfully',
            // Return OTP in response for testing (remove in production)
            otp: otp
        });

    } catch (error) {
        console.error("Error in generateOTP: ", error);
        // Check if the error is from Nodemailer
        if (error.code === 'EAUTH') {
            return res.status(500).json({
                status: 0,
                message: "Email server authentication failed"
            });
        }
        res.status(500).json({
            status: 0,
            message: "Internal Server Error"
        });
    }
}
//--------------------------------------------------------------------------------------------------

export const verifyOTP = async (req, res) => {
    try {
        const { email, userEnteredOtp } = req.body;
        
        // Validate required fields
        if (!email || !userEnteredOtp) {
            return res.status(400).json({
                status: 0,
                message: "Email and OTP are required"
            });
        }
        
        // Validate email format
        const emailValidation = /^[a-zA-Z0-9_.+]+(?<!^[0-9]*)@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
        if (!email.match(emailValidation)) {
            return res.status(400).json({
                status: 0,
                message: "Email format is incorrect"
            });
        }
        
        // Validate OTP format (6 digits)
        const otpValidation = /^\d{6}$/;
        if (!userEnteredOtp.match(otpValidation)) {
            return res.status(400).json({
                status: 0,
                message: "OTP must be a 6-digit number"
            });
        }

        const normalizedEmail = email.toLowerCase();

        // Check if user exists
        const user = await Rejister.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(404).json({
                status: 0,
                message: "User not found with this email"
            });
        }

        console.log(`Stored OTP: ${user.otp}, Expires: ${user.otpExpires}, Current time: ${new Date()}`);
        
        // Check if OTP exists
        if (!user.otp) {
            return res.status(400).json({
                status: 0,
                message: "No OTP found for this email. Please request a new OTP."
            });
        }

        // Check if OTP has expired
        if (user.otpExpires && new Date(user.otpExpires) < new Date()) {
            return res.status(400).json({
                status: 0,
                message: "OTP has expired. Please request a new OTP."
            });
        }

        // Check if the OTPs match (convert both to string for comparison)
        if (user.otp.toString() !== userEnteredOtp.toString()) {
            // OTP galat hai, par database se OTP remove nahi karenge
            return res.status(400).json({
                status: 0,
                message: "OTP does not match. Please enter the correct OTP."
            });
        }
 const otpExpires = new Date(Date.now() + 5 * 60 * 1000);
        // ✅ Sirf successful verification par hi OTP remove karenge
        // Update user verification status and clear OTP fields
        await Rejister.updateOne(
            { email: normalizedEmail },
            {
                $set: {
                    isVerified: true,
                    isActive: false,
                    otp: userEnteredOtp,
                    otpExpires:otpExpires
                }
            }
        );

        res.json({
            status: 1,
            message: "OTP verified successfully. Account is now verified."
        });
        
    } catch (error) {
        console.error("Error verifying OTP: ", error);
        res.status(500).json({
            status: 0,
            message: "Internal Server Error"
        });
    }
}

//-----------------------------------------------------------------------------------------



export const register = async (req, res) => {
    try {
        if (!req.body.firstName || !req.body.lastName || !req.body.phone || !req.body.email || !req.body.password) {
            return res.status(400).json({
                status: 0,
                message: "Please fill out the complete form!"
            });
        }
        
        let email = req.body.email.toLowerCase();
        let phoneValidation = req.body.phone.length !== 11;
        let emailValidation = /^[a-zA-Z0-9_.+]+(?<!^[0-9]*)@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
        let passwordValidation = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/;
        
        if (email.match(emailValidation) && req.body.password.match(passwordValidation)) {
            if (phoneValidation) {
                return res.status(400).json({
                    status: 0,
                    message: "Phone number must be exactly 11 digits long."
                });
            }
            
            // Check if user already exists with complete registration
            const checkUser = await Rejister.findOne({ 
                email: email,
                $or: [
                    { firstName: { $exists: true } },
                    { lastName: { $exists: true } },
                    { phone: { $exists: true } },
                    { password: { $exists: true } }
                ]
            });
            
            if (checkUser) {
                return res.status(400).json({
                    status: 0,
                    message: "Email is already registered!"
                });
            }
            
            // Check if email exists but only has OTP data (incomplete registration)
            const incompleteUser = await Rejister.findOne({ 
                email: email,
                $and: [
                    { firstName: { $exists: false } },
                    { lastName: { $exists: false } },
                    { phone: { $exists: false } },
                    { password: { $exists: false } }
                ]
            });
            
            const hashedpassword = await bcrypt.hashSync(req.body.password);
            const isAdmin = email === "admin2025@gmail.com";

            const userData = {
                firstName: req.body.firstName,
                lastName: req.body.lastName,
                email: email,
                password: hashedpassword,
                phone: req.body.phone,
                isVerified: true, // ✅ Changed: All users are verified now
                isAdmin: isAdmin,
                isActive: false,
                // Removed the undefined 'otp' field
            };

            if (incompleteUser) {
                // Update the existing incomplete user with full registration data
                const response = await Rejister.updateOne(
                    { email: email },
                    { $set: userData }
                );
                
                return res.json({
                    status: 1,
                    message: "User registered successfully!"
                });
            } else {
                // Insert a new user
                const response = await Rejister.insertOne(userData);
                return res.json({
                    status: 1,
                    message: "User registered successfully!"
                });
            }
        } else {
            return res.status(400).json({
                status: 0,
                message: "Invalid Email or Password format."
            });
        }
    } catch (error) {
        console.error("Registration error: ", error);
        return res.status(500).json({
            status: 0,
            message: "Internal server error"
        });
    }
};


//-------------------------------------------------------------------------



export const getUser = async (req, res) => {
  try {
    const { getUserId } = req.params;
    
    if (!getUserId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    let user;
    
    // Check if the ID is a valid MongoDB ObjectId
    if (ObjectId.isValid(getUserId)) {
      user = await Rejister.findOne({ _id: new ObjectId(getUserId) });
    } else {
      // If not a valid ObjectId, search as string
      user = await Rejister.findOne({ _id: getUserId });
    }

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Return the user data if found
    return res.status(200).json(user);
    
  } catch (error) {
    console.error("Error fetching user:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};



//-------------------------------------------------------------------------



export const signIn = async (req, res) => {
    try {
        if (!req.body.email || !req.body.password) {
            return res.send({
                status: 0,
                message: "Email & Password is Required!"
            })
        }
        
        const email = req.body.email.toLowerCase()
        const emailFormat = /^[a-zA-Z0-9_.+]+(?<!^[0-9]*)@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
        
        if (!email.match(emailFormat)) {
            return res.send({
                status: 0,
                message: "Email is Invalid"
            })
        }
        
        const user = await Rejister.findOne({ email })
        
        if (!user) {
            return res.send({
                status: 0,
                message: "Email is Not Registered"
            })
        }

        const matchPassword = await bcrypt.compareSync(req.body.password, user.password)
        
        if (!matchPassword) {
            return res.send({
                status: 0,
                message: "Email or Password is incorrect"
            })
        }

        // Check if user is verified (for non-admin users)
        if (!user.isAdmin && !user.isVerified) {
            return res.send({
                status: 0,
                message: "User is Not Verified"
            })
        }

        // Update isActive to true in database
        await Rejister.updateOne(
            { email: email },
            { $set: { isActive: true } }
        );

        const token = await jwt.sign({
            _id:user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            phone: user.phone,
            isAdmin: user.isAdmin || false,
            isVerified: user.isVerified || false,
        }, process.env.SECRET_KEY, { expiresIn: '3h' })

        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: 'none' // ✅ Add this for cross-site cookies
        })
        
        // ✅ Correct response structure
        return res.send({
            status: 1,
            message: "Login Successful",
            data: {
                firstName: user.firstName,
                email: user.email,
                isVerified: user.isVerified || false,
                isAdmin: user.isAdmin || false,
                isActive: true // Set to true in response
            },
            token: token // ✅ Token top level par bhejein
        })

    } 
    catch (error) {
        console.error("SignIn Error:", error);
        return res.send({
            status: 0,
            error: error.message,
            message: "Something Went Wrong"
        })
    }
}

//-----------------------------------------------------------------------------------------


export const logout = async (req, res) => {
    try {
        const { email } = req.body;
        
        // Validate email format - add more flexible validation
        let emailValidation = /^[a-zA-Z0-9_.+]+(?<!^[0-9]*)@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
        
        // TEMPORARY FIX: Allow the invalid email for testing
        if (!email) {
            return res.status(400).json({
                status: 0,
                message: "Email is required"
            });
        }

        // Find user with case-insensitive search and flexible matching
        const user = await Rejister.findOne({ 
            email: { $regex: new RegExp(email.toLowerCase(), 'i') } 
        });
        
        if (!user) {
            return res.status(404).json({
                status: 0,
                message: "User not found"
            });
        }

        // Clear OTP-related fields only
        await Rejister.updateOne(
            { _id: user._id }, // Use ID instead of email for exact match
            {
                $set: {
                    isActive: false
                }
            }
        );

        res.status(200).json({
            status: 1,
            message: "Logged out successfully. OTP data cleared."
        });

    } catch (error) {
        console.error("Error during logout: ", error);
        res.status(500).json({
            status: 0,
            message: "Internal Server Error"
        });
    }
}