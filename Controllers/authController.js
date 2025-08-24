import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { client } from "../dbConfig.js"
import crypto from 'crypto';
import nodemailer from 'nodemailer';
const myDB = client.db("Ecommerce")
const Rejister = myDB.collection("Rejistaration")

export const register = async (req, res) => {
    if (!req.body.firstName || !req.body.lastName || !req.body.phone || !req.body.email || !req.body.password) {
        res.send("Please fillout Complte Form!")

    }
    else {
    let email = req.body.email.toLowerCase()
    let phoneValidation = req.body.phone.length !== 11
    let emailValidation = /^[a-zA-Z0-9_.+]+(?<!^[0-9]*)@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
    let passwordValidation = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/;
    
    if (email.match(emailValidation) && req.body.password.match(passwordValidation)){
        if(phoneValidation){
            return res.send({
                status:0,
                message:"Phone number must be exactly 11 digits long."
            })
        }
        
        const checkUser = await Rejister.findOne({ email: email })
        if (checkUser) {
            return res.send("Email is Alrady Rejistered!")
        }
        else {
            const hashedpassword = await bcrypt.hashSync(req.body.password)

            const isAdmin = email === "admin2025@gmail.com";

            const user = {
                firstName: req.body.firstName,
                lastName: req.body.lastName,
                email: email,
                password: hashedpassword,
                phone: req.body.phone,

                isVerified: isAdmin ? true : false, // Admin ko auto verify
                isAdmin: isAdmin,

                isVerified: { type: Boolean, default: false },
                otp: String,
                otpExpires: Date
            }
            const response = await Rejister.insertOne(user);
            return res.send("User Added Successfully")
        }
        } else {
            return res.send("Invalid Email & Password.")
        }
    }
}



//-------------------------------------------------------------------------


export const generateOTP = async (req, res) => {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: 'zaeemahmedkhan12@gmail.com',
            pass: 'qqffnaixgsueuzlb'
        }
    });

    try {
        let email = req.body.email.toLowerCase();
        let emailValidation = /^[a-zA-Z0-9_.+]+(?<!^[0-9]*)@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;

        if (!email.match(emailValidation)) {
            return res.status(400).json({
                status: 0,
                message: "Email is Incorrect"
            });
        }

        const user = await Rejister.findOne({ email: email });

        if (!user) {
            return res.status(404).json({
                status: 0,
                message: "User is Not found"
            });
        }

        const otp = crypto.randomInt(100000, 999999).toString();
        const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

        // OTP ko database mein save karo
        await Rejister.updateOne(
            { email: email },
            {
                $set: {
                    otp: otp,
                    otpExpires:otpExpires
                }
            }
        );

        const mailOptions = {
            from: 'zaeemahmedkhan12@gmail.com',
            to: email,
            subject: 'Your OTP Code',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
                    <h2 style="color: #333;">OTP Verification</h2>
                    <p>Hello ${user.firstName},</p>
                    <p>Your OTP for verification is: <strong style="font-size: 24px; color: #ff6b6b;">${otp}</strong></p>
                    <p>This OTP will expire in 5 minutes.</p>
                    <br>
                    <p>If you didn't request this, please ignore this email.</p>
                </div>
            `
        };

        transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
                console.error('Error sending email:', error);
                return res.status(500).json({
                    status: 0,
                    message: 'Failed to send OTP email'
                });
            }

            console.log('Email sent: ' + info.response);
            res.json({
                status: 1,
                message: 'OTP generated and sent successfully',
                // Return OTP in response for testing (remove in production)
                otp: otp
            });
        });

    } catch (error) {
        console.error("Error Generating OTP: ", error);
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

        // Check if user exists
        const user = await Rejister.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(404).json({
                status: 0,
                message: "User not found with this email"
            });
        }

        // Debugging: Log what's stored in database
        console.log(`Stored OTP: ${user.otp}, Expires: ${user.otpExpires}, Current time: ${new Date()}`);
        
        // Check if OTP exists
        if (!user.otp) {
            return res.status(400).json({
                status: 0,
                message: "No OTP found for this email. Please request a new OTP."
            });
        }

        
        if (!user.otpExpires || user.otpExpires < new Date()) {
            return res.status(400).json({
                status: 0,
                message: "OTP has expired. Please request a new OTP."
            });
        }

        // Check if the OTPs match
        if (user.otp !== userEnteredOtp) {
            return res.status(400).json({
                status: 0,
                message: "OTP does not match. Please enter the correct OTP."
            });
        }

        // Update user verification status and clear OTP fields
        await Rejister.updateOne(
            { email: email.toLowerCase() },
            {
                $set: {
                    isVerified: true,
                    otp: userEnteredOtp,
                },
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

        const token = await jwt.sign({
            email: user.email,
            firstName: user.firstName,
            isAdmin: user.isAdmin || false
        }, process.env.SECRET_KEY, { expiresIn: '1h' })

        res.cookie("token", token, {
            httpOnly: true,
            secure: true
        })
        
        return res.send({
            status: 1,
            message: "Login Successful",
            data: {
                firstName: user.firstName,
                email: user.email,
                isAdmin: user.isAdmin || false,
                token: token
            }
        })

    } catch (error) {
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
        
        // Validate email format
        let emailValidation = /^[a-zA-Z0-9_.+]+(?<!^[0-9]*)@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
        if (!email || !email.match(emailValidation)) {
            return res.status(400).json({
                status: 0,
                message: "Valid email is required"
            });
        }

        // Check if user exists
        const user = await Rejister.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(404).json({
                status: 0,
                message: "User not found"
            });
        }

        // Clear OTP-related fields only
        await Rejister.updateOne(
            { email: email.toLowerCase() },
            {
                $set: {
                    otp: null,
                    isVerified: false,
                    otpExpires:null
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
