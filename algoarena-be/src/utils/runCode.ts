import { AppError } from "./AppError";
import { httpCode } from "./httpCode";
import { Judge0Status } from "./judge0Status";
import { URL_JUDGE0 } from "./secret";

// Interface đầu vào: 1 test case gồm input và expected output
interface Itestcase{
    input:string,
    expectedOutput:string
}

// Interface kết quả đánh giá: điểm, thời gian, bộ nhớ
interface IResponse{
    point:number,
    time:number,
    memory:number
}

/**
 * Hàm chấm bài bằng Judge0 API
 * @param languageId  - ID ngôn ngữ lập trình (theo chuẩn Judge0)
 * @param sourceCode  - Source code người dùng nộp
 * @param testcases   - Danh sách test case cần kiểm tra
 * @param timeout     - Thời gian tối đa (ms) cho mỗi test case
 * @returns           - Tổng điểm, thời gian và bộ nhớ sử dụng
 * 
 * Cách hoạt động:
 * - Gửi từng test case lên Judge0 API (POST /submissions?wait=true)
 * - Nếu test case nào sai → throw AppError với thông tin test case đó
 * - Nếu đúng và trong thời gian → cộng điểm
 * - Tích lũy thời gian và bộ nhớ qua tất cả test case
 */
async function runCode(languageId:number,sourceCode:string,testcases:Itestcase[],timeout:number): Promise<IResponse> {
    let evaluate:IResponse = {
        point:0,
        time:0,
        memory:0
    } 

    console.log(testcases);
    
        
        for(let i=0; i<testcases.length; i++){
            // Gọi Judge0 API để chạy code với test case thứ i
            const judge0 = await fetch(`${URL_JUDGE0}/submissions?base64_encoded=false&wait=true`,{
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    language_id:languageId,
                    source_code: sourceCode,
                    stdin: testcases[i].input,
                    expected_output:testcases[i].expectedOutput
                })
            })
            const result  = await judge0.json()

            console.log(result);
            
            
            // Nếu không phải Accepted → throw lỗi kèm thông tin test case
            if(result.status?.id !== Judge0Status.Accepted){
                
                throw new AppError(result?.stderr || result?.status?.description || result?.error||result?.compile_output|| result?.message|| "Error",httpCode.OK,"warning",{
                    testcase:testcases[i],
                    result:result
                })
            }
            // Nếu thời gian chạy trong giới hạn → cộng điểm
            if(result.time*1000 <= timeout){
                evaluate.point++;
            }
            // Tích lũy thời gian và bộ nhớ (thời gian Judge0 trả về đơn vị giây → * 1000 → ms)
            evaluate.time += result.time*1000
            evaluate.memory += result.memory
            
        }

    return evaluate
}

export default runCode;